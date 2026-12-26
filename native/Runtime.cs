using System.IO;

// Installed copies can carry a private Node runtime. Source checkouts continue
// to use the Node installation that their setup script checks on PATH.
static class OrbitRuntime
{
    internal static string Node(string root)
    {
        string bundled = Path.Combine(root, "runtime", "node.exe");
        return File.Exists(bundled) ? bundled : "node.exe";
    }
}
