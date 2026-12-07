using System.Security.Cryptography;

namespace Accounts;

public static class Passwords
{
    private const int Iterations = 100_000;

    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, 32);
        return $"pbkdf2${Convert.ToHexString(salt)}${Convert.ToHexString(hash)}";
    }

    public static bool Verify(string password, string stored)
    {
        var parts = stored.Split('$');
        if (parts.Length != 3) return false;
        var candidate = Rfc2898DeriveBytes.Pbkdf2(password, Convert.FromHexString(parts[1]), Iterations, HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(candidate, Convert.FromHexString(parts[2]));
    }
}
