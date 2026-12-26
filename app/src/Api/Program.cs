using Buildwise.Application;
using Buildwise.Infrastructure;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Buildwise.Infrastructure.Auth;
using Buildwise.Application.Auth;
using Buildwise.Application.Placement;
using Buildwise.Application.Identity;
using Buildwise.Application.Reflections;
using Buildwise.Api.Auth;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddProblemDetails();
var path = Environment.GetEnvironmentVariable("BUILDWISE_DB_PATH") ??
    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Buildwise", "slice.db");
Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
using (var db = new BuildwiseDb(path)) db.Database.Migrate();

var attempts = new SqliteAttemptRepository(path);
builder.Services.AddSingleton<IAttemptRepository>(attempts);
builder.Services.AddSingleton<IAttemptStore>(attempts);
builder.Services.AddSingleton<IExpectedFindings, SyntheticExpectedFindings>();
builder.Services.AddSingleton<GetAttemptResultHandler>();
builder.Services.AddSingleton<IMemberDirectory>(new SqliteMemberDirectory(path));
builder.Services.AddSingleton(TestLinkSender.Create());
builder.Services.AddSingleton<ISessionStore>(new SqliteSessionStore(path));
builder.Services.AddSingleton<IAuthService, InMemoryAuthService>();
builder.Services.AddSingleton<ICreateAttemptHandler, CreateAttemptHandler>();
builder.Services.AddSingleton<UpdateDraftHandler>();
builder.Services.AddSingleton<SubmitAttemptHandler>();
builder.Services.AddScoped<RequestCurrentMember>();
builder.Services.AddScoped<ICurrentMember>(services => services.GetRequiredService<RequestCurrentMember>());
builder.Services.AddSingleton<GetOwnedAttemptHandler>();
builder.Services.AddSingleton<IReflectionStore>(new SqliteReflectionStore(path));
builder.Services.AddScoped<ReflectionHandler>();
builder.Services.AddSingleton<IPlacementAssignmentService>(_ => new SqlitePlacementAssignmentService(path, new[]
{
    new PlacementForm("ts-a", "ts", "junior"), new PlacementForm("ts-b", "ts", "junior"),
    new PlacementForm("dotnet-a", "dotnet", "junior"), new PlacementForm("dotnet-b", "dotnet", "junior")
}));

var app = builder.Build();
app.UseMiddleware<SessionResolver>();
app.MapAuthEndpoints();
app.MapGet("/health", () => Results.Ok(new { status = "Healthy" }));
app.MapPost("/api/v1/reflections", (SaveReflectionCommand command, ReflectionHandler handler) =>
{
    return OwnedAttempt(() =>
    {
        var saved = handler.Save(command);
        return new ReflectionReceiptDto(saved.AttemptId, saved.SavedAt);
    });
});
app.MapPost("/api/v1/placements/start", (PlacementStartRequest request, IPlacementAssignmentService service, ICurrentMember currentMember) =>
{
    try { return Results.Ok(service.Assign(currentMember.MemberId, request.Track, request.Level)); }
    catch (ArgumentException ex) { return Results.BadRequest(new { code = "invalid_request", detail = ex.Message }); }
    catch (InvalidOperationException ex) { return Results.UnprocessableEntity(new { code = "placement_unavailable", detail = ex.Message }); }
});
app.MapPost("/api/v1/attempts", (CreateAttemptRequest request, ICreateAttemptHandler handler, ICurrentMember currentMember) =>
{
    try { return Results.Created("/api/v1/attempts", handler.Handle(request, currentMember.MemberId)); }
    catch (ArgumentException ex) { return Results.BadRequest(new { code = "invalid_request", detail = ex.Message }); }
});
app.MapGet("/api/v1/attempts/{id:guid}", (Guid id, GetOwnedAttemptHandler handler, ICurrentMember currentMember) =>
{
    return OwnedAttempt(() => handler.Handle(id, currentMember.MemberId));
});
app.MapPut("/api/v1/attempts/{id:guid}/draft", (Guid id, DraftRequest request, UpdateDraftHandler handler, ICurrentMember currentMember) =>
{
    return OwnedAttempt(() => handler.Handle(id, currentMember.MemberId, request.Findings));
});
app.MapPost("/api/v1/attempts/{id:guid}/submit", (Guid id, SubmitRequest request, SubmitAttemptHandler handler, ICurrentMember currentMember) =>
{
    return OwnedAttempt(() => handler.Handle(id, currentMember.MemberId, request.IdempotencyKey));
});
app.MapGet("/api/v1/attempts/{id:guid}/result", (Guid id, GetAttemptResultHandler handler, ICurrentMember currentMember) =>
{
    return OwnedAttempt(() => handler.Handle(id, currentMember.MemberId));
});
app.Run();

static IResult OwnedAttempt<T>(Func<T> action)
{
    try { return Results.Ok(action()); }
    catch (ResultUnavailableException) { return AccessProblem.Create(409, "result_unavailable", "Result unavailable."); }
    catch (AttemptConflictException) { return AccessProblem.Create(409, "attempt_conflict", "Reload the attempt."); }
    catch (KeyNotFoundException) { return AccessProblem.Create(404, "not_found", "Attempt not found."); }
    catch (UnauthorizedAccessException) { return AccessProblem.Create(403, "forbidden", "Access denied."); }
    catch (ArgumentException ex) { return Results.BadRequest(new { code = "invalid_request", detail = ex.Message }); }
}

public sealed record PlacementStartRequest(string Track, string Level);
public sealed record DraftRequest(IReadOnlyList<FindingRequest> Findings);
public sealed record SubmitRequest(string IdempotencyKey);
public partial class Program { }
