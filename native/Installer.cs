using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;

// The installer contains only source and developer runtimes. Linux guest
// binaries and WebView2 are downloaded and verified by the setup scripts.
sealed class OrbitInstaller : Form
{
    readonly Button install = new Button();
    readonly TextBox log = new TextBox();
    readonly Label stage = new Label(), timing = new Label();
    readonly ProgressBar progress = new ProgressBar();
    readonly Stopwatch elapsed = new Stopwatch();
    readonly Timer tick = new Timer { Interval = 1000 };
    readonly CheckBox consent = new CheckBox();
    readonly Button details = new Button();
    bool running;
    static string Quote(string value) { return "\"" + value.Replace("\"", "\\\"") + "\""; }

    [STAThread]
    static void Main(string[] args)
    {
#if TEST
        if ((args.Length == 2 || args.Length == 3) && args[0] == "--test") {
            string testLog = args[1] + ".test.log";
            object logLock = new object();
            try { Environment.Exit(Run(args[1], args.Length == 3 ? args[2] : null, true, s => { lock (logLock) File.AppendAllText(testLog, s + Environment.NewLine); })); }
            catch (Exception ex) { File.AppendAllText(testLog, ex.Message + Environment.NewLine); Environment.Exit(1); }
        }
#endif
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new OrbitInstaller());
    }
    OrbitInstaller()
    {
        Text = "Orbit setup"; StartPosition = FormStartPosition.CenterScreen;
        Font = new Font("Segoe UI", 10);
        AutoScaleMode = AutoScaleMode.Dpi;
        BackColor = Color.White;
        ForeColor = Color.FromArgb(32,35,60);
        ClientSize = new Size(650, 426);
        FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox=false;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        var heading = new Label { Text = "Install Orbit", Font = new Font("Segoe UI", 22, FontStyle.Bold), AutoSize = true, Location = new Point(28, 20) };
        var description = new Label { Text = "Windows x64    /    Current user\r\n\r\nAllow about 1-2 GB of internet data for a first installation. Setup downloads QEMU, Linux, app packages and WebView2 if needed. Cached files may reduce usage. Retries can use more. Close Orbit before updating.", Location = new Point(32, 72), Size = new Size(585, 106) };
        consent.Text="I agree to download the required components on this network.";
        consent.SetBounds(32,180,585,30);
        stage.SetBounds(32,229,585,24);
        stage.Text="Ready to install";
        progress.SetBounds(32,260,585,15);
        progress.AccessibleName="Estimated installation progress";
        timing.SetBounds(32,286,585,32);
        timing.Text="No additional downloads until you confirm.";
        install.Text="Install or update"; install.SetBounds(422,344,195,46);
        install.BackColor=Color.FromArgb(66,59,160);install.ForeColor=Color.White;
        install.FlatStyle=FlatStyle.Flat;install.Enabled=false;
        consent.CheckedChanged+=(s,e)=>install.Enabled=consent.Checked&&!running;
        details.Text="Show details";details.SetBounds(32,344,148,46);
        log.Multiline=true;log.ReadOnly=true;log.ScrollBars=ScrollBars.Vertical;
        log.SetBounds(32,410,585,135);log.Visible=false;
        details.Click+=(s,e)=>{
            log.Visible=!log.Visible;
            ClientSize=new Size(ClientSize.Width,log.Visible?log.Bottom+28:install.Bottom+36);
            details.Text=log.Visible?"Hide details":"Show details";
        };
        tick.Tick+=(s,e)=>RefreshTime();
        Controls.AddRange(new Control[] { heading, description, consent, stage, progress, timing, install, details, log });
        FormClosing += (sender, e) => { if (running) { e.Cancel = true; MessageBox.Show("Wait for setup to finish before closing this window.", "Orbit setup"); } };
        install.Click += async (sender, e) => {
            if (!consent.Checked||running) return;
            running=true;install.Enabled=false;consent.Enabled=false;log.Clear();
            progress.Value=0;elapsed.Restart();tick.Start();
            SetStage(1,"Preparing files");
            var target = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Orbit");
            try {
                int code = await Task.Run(() => Run(target, null, false, Append));
                Finish(code==0);
            } catch (Exception ex) { Append(ex.Message);Finish(false); }
        };
    }
    void Finish(bool ok)
    {
        tick.Stop();elapsed.Stop();running=false;
        if(ok) progress.Value=100;
        stage.Text=ok?"Installed. Open Orbit from Start.":"Setup stopped. Check the details and try again.";
        timing.Text="Elapsed "+Duration(elapsed.Elapsed.TotalSeconds);
        if(!ok&&!log.Visible)details.PerformClick();
        consent.Checked=false;consent.Enabled=!ok;install.Enabled=ok;
        if(ok){install.Text="Done";install.Click+=(s,e)=>Close();}
    }
    static string Duration(double seconds)
    {
        return ((int)seconds/60)+"m "+((int)seconds%60).ToString("00")+"s";
    }
    void RefreshTime()
    {
        double seconds=elapsed.Elapsed.TotalSeconds;
        int percent=progress.Value;
        string estimate=percent<8||seconds<5?"Estimating time left":
            "About "+Duration(Math.Max(1,seconds*(100-percent)/percent))+" left";
        timing.Text=percent+"% estimated     |     "+Duration(seconds)+" elapsed     |     "+estimate;
    }
    void SetStage(int value,string label)
    {
        if(value<progress.Value)return;
        progress.Value=value;stage.Text=label;RefreshTime();
    }
    void Append(string line)
    {
        if (IsDisposed) return;
        if (InvokeRequired) { BeginInvoke(new Action<string>(Append), line); return; }
        if(running&&line.StartsWith("ORBIT_PROGRESS ")){
            string[] fields=line.Split(new[]{' '},3);
            int value;
            if(fields.Length==3&&int.TryParse(fields[1],out value)&&value>0&&value<100)
                SetStage(value,fields[2]);
            return;
        }
        log.AppendText(line + Environment.NewLine);
    }
    static int Run(string target, string seed, bool test, Action<string> output)
    {
        string temp = Path.Combine(Path.GetTempPath(), "OrbitSetup-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(temp);
        try {
            foreach (string name in new [] { "one-click.ps1", "source.zip", "source.sha256", "node.zip", "python.zip", "seven.exe", "seven-source.7z" }) {
                using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("Orbit." + name)) {
                    if (input == null) throw new Exception("Missing installer payload: " + name);
                    using (var file = File.Create(Path.Combine(temp, name))) input.CopyTo(file);
                }
            }
            string script = Path.Combine(temp, "one-click.ps1");
            string arguments = "-NoProfile -ExecutionPolicy Bypass -File " + Quote(script) +
                " -Target " + Quote(target) + " -SourceArchive " + Quote(Path.Combine(temp,"source.zip")) +
                " -SourceSha256 " + Quote(File.ReadAllText(Path.Combine(temp,"source.sha256")).Trim()) +
                " -NodeArchive " + Quote(Path.Combine(temp,"node.zip")) + " -PythonArchive " + Quote(Path.Combine(temp,"python.zip")) +
                " -SevenArchive " + Quote(Path.Combine(temp,"seven.exe")) + " -SevenSourceArchive " + Quote(Path.Combine(temp,"seven-source.7z"));
#if TEST
            if (test) arguments += " -NoShortcuts -AllowActiveServerForTest" + (String.IsNullOrEmpty(seed) ? "" : " -TestSeed " + Quote(seed));
#endif
            var info = new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell/v1.0/powershell.exe"), arguments) {
                UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true
            };
            string systemModules = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), "WindowsPowerShell/v1.0/Modules");
            info.EnvironmentVariables["PSModulePath"] = systemModules + ";" + (Environment.GetEnvironmentVariable("PSModulePath") ?? "");
            using (var process = new Process { StartInfo = info }) {
                process.OutputDataReceived += (s,e) => { if (e.Data != null) output(e.Data); };
                process.ErrorDataReceived += (s,e) => { if (e.Data != null) output(e.Data); };
                process.Start(); process.BeginOutputReadLine(); process.BeginErrorReadLine();
                process.WaitForExit(); process.WaitForExit(); return process.ExitCode;
            }
        } finally {
            string tempRoot = Path.GetFullPath(Path.GetTempPath()).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            if (Path.GetFullPath(temp).StartsWith(tempRoot, StringComparison.OrdinalIgnoreCase) && Path.GetFileName(temp).StartsWith("OrbitSetup-", StringComparison.Ordinal))
                try { Directory.Delete(temp, true); } catch (IOException) {} catch (UnauthorizedAccessException) {}
        }
    }
}
