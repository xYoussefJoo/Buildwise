using System.Text.Json;

namespace Clinic;

/// <summary>One JSON object per line, the same format as logs/app.log.</summary>
public static class Log
{
    public static void Write(string level, string msg, object? fields = null)
    {
        var line = new Dictionary<string, object?> { ["ts"] = DateTime.UtcNow.ToString("O"), ["level"] = level, ["msg"] = msg };
        if (fields is not null)
            foreach (var p in fields.GetType().GetProperties()) line[p.Name] = p.GetValue(fields);
        Console.WriteLine(JsonSerializer.Serialize(line));
    }
}
