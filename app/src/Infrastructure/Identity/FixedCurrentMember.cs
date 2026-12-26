using Buildwise.Application.Identity;
namespace Buildwise.Infrastructure.Identity;
public sealed class FixedCurrentMember(string memberId) : ICurrentMember
{
    public string MemberId { get; } = string.IsNullOrWhiteSpace(memberId) ? throw new ArgumentException("Member ID is required.") : memberId;
}
