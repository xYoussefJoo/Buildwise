namespace Buildwise.Application.Identity;

public interface IPilotRoles
{
    string Role(string memberId);
    string? ReviewerFor(Guid id);
}
