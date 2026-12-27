using System.Text.Json.Serialization;

namespace Buildwise.Application;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdatePreferences(string? Track, string? Level, string? Goal);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record RecordConsent(string Purpose, string PolicyVersion, [property: JsonRequired] bool Granted);

public sealed record ConsentDto(string Purpose, string PolicyVersion, bool Granted);
public sealed record MemberProfileDto(string Role, string? Track, string? Level, string? Goal,
    IReadOnlyList<ConsentDto> Consents, string Status, bool AiScoringEnabled);

public interface IOnboarding
{
    MemberProfileDto Read(string owner);
    void Update(string owner, UpdatePreferences change);
    void Record(string owner, RecordConsent decision);
}
