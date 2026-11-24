using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Shapes;
using System.Windows.Threading;

namespace AntigravitySplashLauncher
{
    internal sealed class ThemePalette
    {
        public bool BootIntro = true;
        public string BootStyle = "line";
        public Color Primary = (Color)ColorConverter.ConvertFromString("#38BDF8");
        public Color Secondary = (Color)ColorConverter.ConvertFromString("#E2E8F0");
    }

    internal static class NativeMethods
    {
        [DllImport("user32.dll")]
        internal static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        internal static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);

        internal const int SW_SHOW = 5;
        internal const int SW_RESTORE = 9;
    }

    internal sealed class SplashWindow : Window
    {
        private readonly ThemePalette _palette;
        private readonly string _repoRoot;
        private readonly string _targetExe;
        private readonly string _extraArgs;
        private readonly bool _previewMode;
        private readonly Stopwatch _stopwatch = new Stopwatch();

        private ScaleTransform _fillScale;
        private TranslateTransform _planeTranslate;
        private Border _trackWrap;
        private TextBlock _pctText;
        private TextBlock _statusText;
        private Border _fillBar;

        private bool _launched;
        private bool _finishing;
        private int _lastPct = -1;
        private const double DurationMs = 4500.0;
        private const double MaxWaitExtraMs = 2600.0;

        public SplashWindow(ThemePalette palette, string repoRoot, string targetExe, string extraArgs, bool previewMode)
        {
            _palette = palette;
            _repoRoot = repoRoot;
            _targetExe = targetExe;
            _extraArgs = extraArgs;
            _previewMode = previewMode;

            Title = "Antigravity";
            WindowStyle = WindowStyle.None;
            ResizeMode = ResizeMode.NoResize;
            WindowState = WindowState.Maximized;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            Topmost = true;
            ShowInTaskbar = false;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            Opacity = 1.0;

            BuildVisualTree();

            KeyDown += (s, e) =>
            {
                if (e.Key == Key.Escape)
                {
                    e.Handled = true;
                    CompleteAndClose(true);
                }
            };

            ContentRendered += OnContentRendered;
        }

        private void BuildVisualTree()
        {
            var root = new Grid();

            // Dark obsidian backdrop with subtle theme-matched radial glow
            var baseBg = new Border { Background = new SolidColorBrush(Color.FromRgb(5, 7, 13)) };
            root.Children.Add(baseBg);

            var glowBrush = new RadialGradientBrush
            {
                Center = new Point(0.5, 0.48),
                GradientOrigin = new Point(0.5, 0.48),
                RadiusX = 0.45,
                RadiusY = 0.42
            };
            glowBrush.GradientStops.Add(new GradientStop(Color.FromArgb(44, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.0));
            glowBrush.GradientStops.Add(new GradientStop(Color.FromArgb(0, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 1.0));
            root.Children.Add(new Border { Background = glowBrush, IsHitTestVisible = false });

            // Top-right Skip button
            var skipBtn = new Button
            {
                Content = "BỎ QUA ▸",
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, 22, 28, 0),
                Padding = new Thickness(12, 5, 12, 5),
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 11,
                Foreground = new SolidColorBrush(Color.FromRgb(212, 212, 216)),
                Background = new SolidColorBrush(Color.FromArgb(14, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(46, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            skipBtn.Click += (s, e) => CompleteAndClose(true);
            root.Children.Add(skipBtn);

            // Center layout stack
            var centerGrid = new Grid
            {
                HorizontalAlignment = HorizontalAlignment.Stretch,
                VerticalAlignment = VerticalAlignment.Center
            };
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(28) });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(24) });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

            // Top: Wordmark + Status
            var topStack = new StackPanel
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                Orientation = Orientation.Vertical
            };
            var titleText = new TextBlock
            {
                Text = "A N T I G R A V I T Y",
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 21,
                FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(Color.FromRgb(248, 250, 252)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 14,
                    ShadowDepth = 0,
                    Opacity = 0.45
                }
            };
            _statusText = new TextBlock
            {
                Text = "ĐANG KHỞI TẠO HỆ THỐNG...",
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 11.5,
                Foreground = new SolidColorBrush(Color.FromRgb(148, 163, 184)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 10, 0, 0)
            };
            topStack.Children.Add(titleText);
            topStack.Children.Add(_statusText);
            Grid.SetRow(topStack, 0);
            centerGrid.Children.Add(topStack);

            // Middle: 3/4 screen width horizontal straight line + Airplane SVG
            _trackWrap = new Border
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
                Height = 36
            };

            var trackGrid = new Grid
            {
                VerticalAlignment = VerticalAlignment.Center,
                Height = 36,
                ClipToBounds = false
            };

            var trackBg = new Border
            {
                Height = 2.5,
                CornerRadius = new CornerRadius(2),
                Background = new SolidColorBrush(Color.FromArgb(38, 255, 255, 255)),
                VerticalAlignment = VerticalAlignment.Center
            };
            trackGrid.Children.Add(trackBg);

            _fillScale = new ScaleTransform(0.0, 1.0);
            var fillBrush = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0.5),
                EndPoint = new Point(1, 0.5)
            };
            fillBrush.GradientStops.Add(new GradientStop(_palette.Primary, 0.0));
            fillBrush.GradientStops.Add(new GradientStop(_palette.Secondary, 0.78));
            fillBrush.GradientStops.Add(new GradientStop(Colors.White, 1.0));

            _fillBar = new Border
            {
                Height = 2.5,
                CornerRadius = new CornerRadius(2),
                Background = fillBrush,
                VerticalAlignment = VerticalAlignment.Center,
                RenderTransformOrigin = new Point(0.0, 0.5),
                RenderTransform = _fillScale,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 12,
                    ShadowDepth = 0,
                    Opacity = 0.85
                }
            };
            trackGrid.Children.Add(_fillBar);

            // Airplane vector icon gliding left -> right along the exact tip of the 3/4 line
            _planeTranslate = new TranslateTransform(0.0, 0.0);
            var planeHost = new Grid
            {
                Width = 28,
                Height = 28,
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(-14, 0, 0, 0),
                RenderTransform = _planeTranslate,
                IsHitTestVisible = false
            };

            var planePath = new System.Windows.Shapes.Path
            {
                Data = Geometry.Parse("M21.5 12c0-.95-.9-1.7-2.25-1.7h-4.6L9.4 3.2c-.25-.35-.65-.55-1.08-.55H6.9c-.4 0-.68.38-.56.76l2.35 6.89H4.8L3.1 7.95c-.18-.25-.46-.4-.77-.4H1.6c-.35 0-.6.33-.5.67L2.35 12 1.1 15.78c-.1.34.15.67.5.67h.73c.31 0 .59-.15.77-.4l1.7-2.35h3.89l-2.35 6.89c-.12.38.16.76.56.76h1.42c.43 0 .83-.2 1.08-.55l5.25-7.1h4.6c1.35 0 2.25-.75 2.25-1.7z"),
                Fill = Brushes.White,
                Stretch = Stretch.Uniform,
                Width = 26,
                Height = 26,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 10,
                    ShadowDepth = 0,
                    Opacity = 0.9
                }
            };
            planeHost.Children.Add(planePath);
            trackGrid.Children.Add(planeHost);

            _trackWrap.Child = trackGrid;
            Grid.SetRow(_trackWrap, 2);
            centerGrid.Children.Add(_trackWrap);

            // Bottom: Percentage + Hint
            var bottomStack = new StackPanel
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                Orientation = Orientation.Vertical
            };
            _pctText = new TextBlock
            {
                Text = "0%",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 27,
                FontWeight = FontWeights.SemiBold,
                Foreground = new SolidColorBrush(Color.FromRgb(248, 250, 252)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 14,
                    ShadowDepth = 0,
                    Opacity = 0.45
                }
            };
            var hintText = new TextBlock
            {
                Text = "NHẤN ESC ĐỂ BỎ QUA",
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 10,
                Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 6, 0, 0)
            };
            bottomStack.Children.Add(_pctText);
            bottomStack.Children.Add(hintText);
            Grid.SetRow(bottomStack, 4);
            centerGrid.Children.Add(bottomStack);

            root.Children.Add(centerGrid);
            Content = root;

            SizeChanged += (s, e) => UpdateTrackWidth();
        }

        private void UpdateTrackWidth()
        {
            double w = ActualWidth > 0 ? ActualWidth : SystemParameters.PrimaryScreenWidth;
            double trackW = Math.Max(280.0, Math.Min(1280.0, w * 0.75));
            _trackWrap.Width = trackW;
        }

        private void OnContentRendered(object sender, EventArgs e)
        {
            UpdateTrackWidth();
            _stopwatch.Start();
            CompositionTarget.Rendering += OnRenderFrame;

            if (!_previewMode && !_launched)
            {
                _launched = true;
                // Start background daemon & Antigravity right after frame 0 paints so the logo never shows
                ThreadPool.QueueUserWorkItem(_ =>
                {
                    try
                    {
                        Program.EnsureDaemonRunning(_repoRoot);
                        Program.LaunchAntigravity(_targetExe, _extraArgs);
                    }
                    catch { }
                });
            }
        }

        private void OnRenderFrame(object sender, EventArgs e)
        {
            if (_finishing) return;

            double elapsed = _stopwatch.Elapsed.TotalMilliseconds;
            double rawT = Math.Min(1.0, elapsed / DurationMs);

            // If real launch and Antigravity main window isn't ready yet, hold smoothly at 99% up to MaxWaitExtraMs
            if (!_previewMode && rawT >= 0.99 && elapsed < DurationMs + MaxWaitExtraMs)
            {
                if (!Program.IsAntigravityWindowReady())
                {
                    rawT = 0.99;
                }
            }

            double trackW = _trackWrap.Width > 0 ? _trackWrap.Width : (SystemParameters.PrimaryScreenWidth * 0.75);
            _fillScale.ScaleX = rawT;
            _planeTranslate.X = rawT * trackW;

            int pct = Math.Min(100, (int)Math.Round(rawT * 100.0));
            if (pct != _lastPct)
            {
                _lastPct = pct;
                _pctText.Text = pct + "%";
                if (pct >= 100) _statusText.Text = "HOÀN TẤT • SẴN SÀNG";
                else if (pct >= 88) _statusText.Text = "ĐANG HOÀN THIỆN...";
                else if (pct >= 58) _statusText.Text = "ĐANG ĐỒNG BỘ HÌNH NỀN...";
                else if (pct >= 24) _statusText.Text = "ĐANG NẠP GIAO DIỆN & TÀI NGUYÊN...";
                else _statusText.Text = "ĐANG KHỞI TẠO HỆ THỐNG...";
            }

            if (rawT >= 1.0)
            {
                CompleteAndClose(false);
            }
        }

        private void CompleteAndClose(bool instant)
        {
            if (_finishing) return;
            _finishing = true;
            CompositionTarget.Rendering -= OnRenderFrame;

            if (!_previewMode)
            {
                Program.BringAntigravityToFront();
            }

            if (instant)
            {
                Close();
                return;
            }

            // Brief completion glow hold, then smooth fade out
            var holdTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(220) };
            holdTimer.Tick += (s, e) =>
            {
                holdTimer.Stop();
                if (!_previewMode)
                {
                    Program.BringAntigravityToFront();
                }
                var fade = new DoubleAnimation(1.0, 0.0, new Duration(TimeSpan.FromMilliseconds(360)))
                {
                    EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
                };
                fade.Completed += (fs, fe) => Close();
                BeginAnimation(OpacityProperty, fade);
            };
            holdTimer.Start();
        }
    }

    internal static class Program
    {
        private static string ResolveAntigravityExe(string overridePath)
        {
            if (!string.IsNullOrWhiteSpace(overridePath) && File.Exists(overridePath))
                return overridePath;

            string localApp = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] candidates =
            {
                System.IO.Path.Combine(localApp, "Programs", "antigravity", "Antigravity.exe"),
                System.IO.Path.Combine(localApp, "Programs", "Antigravity", "Antigravity.exe")
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c)) return c;
            }
            return candidates[0];
        }

        private static Color ParseHexOrDefault(string hex, Color fallback)
        {
            if (string.IsNullOrWhiteSpace(hex)) return fallback;
            try
            {
                object obj = ColorConverter.ConvertFromString(hex.Trim());
                if (obj is Color) return (Color)obj;
            }
            catch { }
            return fallback;
        }

        private static ThemePalette LoadPalette(string repoRoot)
        {
            var palette = new ThemePalette();
            var serializer = new JavaScriptSerializer();
            string themeName = null;

            try
            {
                string cfgPath = System.IO.Path.Combine(repoRoot, "theme_config.json");
                if (File.Exists(cfgPath))
                {
                    var cfg = serializer.Deserialize<Dictionary<string, object>>(File.ReadAllText(cfgPath, Encoding.UTF8));
                    if (cfg != null)
                    {
                        object v;
                        if (cfg.TryGetValue("bootIntro", out v) && v is bool)
                            palette.BootIntro = (bool)v;
                        if (cfg.TryGetValue("bootStyle", out v) && v is string)
                            palette.BootStyle = ((string)v).Trim();
                        if (cfg.TryGetValue("themeName", out v) && v is string)
                            themeName = ((string)v).Trim();
                    }
                }
            }
            catch { }

            try
            {
                string themesPath = System.IO.Path.Combine(repoRoot, "themes", "themes.json");
                if (File.Exists(themesPath))
                {
                    var themes = serializer.Deserialize<Dictionary<string, object>>(File.ReadAllText(themesPath, Encoding.UTF8));
                    if (themes != null && themes.Count > 0)
                    {
                        Dictionary<string, object> active = null;
                        if (!string.IsNullOrEmpty(themeName) && themes.ContainsKey(themeName))
                            active = themes[themeName] as Dictionary<string, object>;
                        if (active == null)
                            active = themes.Values.FirstOrDefault() as Dictionary<string, object>;

                        if (active != null)
                        {
                            object pVal, sVal;
                            if (active.TryGetValue("primary", out pVal) && pVal is string)
                                palette.Primary = ParseHexOrDefault((string)pVal, palette.Primary);
                            if (active.TryGetValue("secondary", out sVal) && sVal is string)
                                palette.Secondary = ParseHexOrDefault((string)sVal, palette.Secondary);
                        }
                    }
                }
            }
            catch { }

            return palette;
        }

        internal static bool IsAntigravityRunning()
        {
            try
            {
                return Process.GetProcessesByName("Antigravity").Length > 0;
            }
            catch
            {
                return false;
            }
        }

        internal static bool IsAntigravityWindowReady()
        {
            try
            {
                foreach (var p in Process.GetProcessesByName("Antigravity"))
                {
                    try
                    {
                        if (p.MainWindowHandle != IntPtr.Zero) return true;
                    }
                    catch { }
                }
            }
            catch { }
            return false;
        }

        internal static void BringAntigravityToFront()
        {
            try
            {
                foreach (var p in Process.GetProcessesByName("Antigravity"))
                {
                    try
                    {
                        if (p.MainWindowHandle != IntPtr.Zero)
                        {
                            NativeMethods.ShowWindowAsync(p.MainWindowHandle, NativeMethods.SW_SHOW);
                            NativeMethods.SetForegroundWindow(p.MainWindowHandle);
                            break;
                        }
                    }
                    catch { }
                }
            }
            catch { }
        }

        internal static void EnsureDaemonRunning(string repoRoot)
        {
            try
            {
                string pidFile = System.IO.Path.Combine(repoRoot, "daemon.pid");
                string daemonJs = System.IO.Path.Combine(repoRoot, "daemon", "theme_daemon.js");
                DateTime daemonScriptMtime = File.Exists(daemonJs) ? File.GetLastWriteTime(daemonJs) : DateTime.MinValue;

                if (File.Exists(pidFile))
                {
                    int pid;
                    if (int.TryParse(File.ReadAllText(pidFile).Trim(), out pid) && pid > 0)
                    {
                        try
                        {
                            var proc = Process.GetProcessById(pid);
                            if (proc != null && !proc.HasExited && string.Equals(proc.ProcessName, "node", StringComparison.OrdinalIgnoreCase))
                            {
                                // Keep running daemon if it is already running the latest theme_daemon.js
                                if (proc.StartTime >= daemonScriptMtime)
                                    return;
                                // Otherwise restart it so the latest daemon code takes effect automatically
                                try { proc.Kill(); proc.WaitForExit(800); } catch { }
                            }
                        }
                        catch { }
                    }
                }

                string vbsPath = System.IO.Path.Combine(repoRoot, "silent-start.vbs");
                if (File.Exists(vbsPath))
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = "wscript.exe",
                        Arguments = "\"" + vbsPath + "\"",
                        WorkingDirectory = repoRoot,
                        UseShellExecute = false,
                        CreateNoWindow = true
                    });
                }
            }
            catch { }
        }

        internal static void LaunchAntigravity(string targetExe, string extraArgs)
        {
            if (string.IsNullOrWhiteSpace(targetExe) || !File.Exists(targetExe)) return;
            string args = "--remote-debugging-port=9333";
            if (!string.IsNullOrWhiteSpace(extraArgs))
                args += " " + extraArgs;

            Process.Start(new ProcessStartInfo
            {
                FileName = targetExe,
                Arguments = args,
                WorkingDirectory = System.IO.Path.GetDirectoryName(targetExe),
                UseShellExecute = false
            });
        }

        private static void WriteSplashTimestamp(string repoRoot)
        {
            try
            {
                long unixMs = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
                File.WriteAllText(System.IO.Path.Combine(repoRoot, "launcher_splash.ts"), unixMs.ToString(), Encoding.ASCII);
            }
            catch { }
        }

        [STAThread]
        public static void Main(string[] args)
        {
            bool preview = false;
            string targetOverride = null;
            var passArgs = new List<string>();

            foreach (string a in args)
            {
                if (string.Equals(a, "--preview", StringComparison.OrdinalIgnoreCase))
                {
                    preview = true;
                }
                else if (a.StartsWith("--target=", StringComparison.OrdinalIgnoreCase))
                {
                    targetOverride = a.Substring("--target=".Length).Trim('"');
                }
                else if (!a.StartsWith("--remote-debugging-port=", StringComparison.OrdinalIgnoreCase))
                {
                    passArgs.Add(a.Contains(" ") ? "\"" + a + "\"" : a);
                }
            }

            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string repoRoot = Directory.GetParent(exeDir.TrimEnd('\\', '/')).FullName;
            string targetExe = ResolveAntigravityExe(targetOverride);
            string extraArgs = string.Join(" ", passArgs);
            ThemePalette palette = LoadPalette(repoRoot);

            if (!preview)
            {
                // If Antigravity is already running, or user turned off bootIntro / chose Starfield HUD, launch directly
                if (IsAntigravityRunning() || !palette.BootIntro || !string.Equals(palette.BootStyle, "line", StringComparison.OrdinalIgnoreCase))
                {
                    EnsureDaemonRunning(repoRoot);
                    LaunchAntigravity(targetExe, extraArgs);
                    return;
                }

                WriteSplashTimestamp(repoRoot);
            }

            var app = new Application();
            var win = new SplashWindow(palette, repoRoot, targetExe, extraArgs, preview);
            app.Run(win);
        }
    }
}
