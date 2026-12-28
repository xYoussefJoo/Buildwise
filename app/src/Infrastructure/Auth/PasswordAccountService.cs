using System.ComponentModel.DataAnnotations;
using Buildwise.Application.Auth;
using Microsoft.AspNetCore.Identity;

namespace Buildwise.Infrastructure.Auth;

/// <summary>Uses ASP.NET Core Identity's versioned password hashing format for local accounts.</summary>
public sealed class PasswordAccountService(
    IPasswordCredentialStore credentials,
    ISessionStore sessions) : IPasswordAccountService
{
    private sealed record AccountUser(string Email);

    private readonly PasswordHasher<AccountUser> hasher = new();
    private readonly string dummyHash = new PasswordHasher<AccountUser>()
        .HashPassword(new AccountUser("invalid@example.invalid"), "Not a real account password 47!");

    public AuthSessionDto SignUp(PasswordAccountCommand command)
    {
        var email = NormalizeEmail(command.Email);
        if (email is null)
            throw new AccountAuthException(AccountFailureCode.InvalidRequest, "Enter a valid email address.");
        if (command.Password is null || command.Password.Length is < 12 or > 128)
            throw new AccountAuthException(AccountFailureCode.InvalidRequest, "Use a password between 12 and 128 characters.");

        var user = new AccountUser(email);
        var passwordHash = hasher.HashPassword(user, command.Password);
        var memberId = credentials.TryCreate(email, passwordHash);
        if (memberId is null)
            throw new AccountAuthException(AccountFailureCode.AccountUnavailable,
                "This email address cannot be used for a new account.");

        return sessions.Issue(memberId, email);
    }

    public AuthSessionDto Login(PasswordAccountCommand command)
    {
        // This sentinel is rejected by signup normalization and can never resolve to a real account.
        var email = NormalizeEmail(command.Email) ?? "\0invalid-login-identity";
        var password = command.Password ?? string.Empty;
        var credential = credentials.Find(email);
        var user = new AccountUser(email);
        if (password.Length is < 12 or > 128)
        {
            // Never feed an unbounded attacker-controlled string into Identity's PBKDF work.
            _ = hasher.VerifyHashedPassword(user, credential?.PasswordHash ?? dummyHash, "bounded invalid password");
            throw new AccountAuthException(AccountFailureCode.InvalidCredentials, "Email or password is incorrect.");
        }

        var verification = hasher.VerifyHashedPassword(user, credential?.PasswordHash ?? dummyHash, password);
        if (credential is null || verification == PasswordVerificationResult.Failed)
            throw new AccountAuthException(AccountFailureCode.InvalidCredentials, "Email or password is incorrect.");

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
            credentials.UpdateHash(email, hasher.HashPassword(user, password));

        return sessions.Issue(credential.MemberId, email);
    }

    private static string? NormalizeEmail(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var email = value.Trim();
        return email.Length <= 254 && new EmailAddressAttribute().IsValid(email)
            ? email.ToLowerInvariant()
            : null;
    }
}
