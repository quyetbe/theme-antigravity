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
        public Color Secondary = (Color)ColorConverter.ConvertFromString("#A78BFA");
    }

    internal static class NativeMethods
    {
        [DllImport("user32.dll")]
        internal static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        internal static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);

        internal const int SW_SHOW = 5;
    }

    internal sealed class StarDot
    {
        public Ellipse Shape;
        public TranslateTransform Pos;
        public double X;
        public double Y;
        public double Speed;
        public double BaseAlpha;
        public double Phase;
        public double Freq;
    }

    internal sealed class SplashWindow : Window
    {
        private readonly ThemePalette _palette;
        private readonly string _repoRoot;
        private readonly string _targetExe;
        private readonly string _extraArgs;
        private readonly bool _previewMode;
        private readonly Stopwatch _stopwatch = new Stopwatch();
        private readonly List<StarDot> _stars = new List<StarDot>();

        private Grid _sceneRoot;
        private ScaleTransform _sceneScale;
        private Canvas _starCanvas;
        private ScaleTransform _fillCoreScale;
        private ScaleTransform _fillGlowScale;
        private TranslateTransform _planeTranslate;
        private Ellipse _destBeacon;
        private Ellipse _destRing;
        private ScaleTransform _destRingScale;
        private Border _trackWrap;
        private TextBlock _pctText;
        private TextBlock _statusText;
        private TextBlock _clockText;
        private Ellipse _statusDot;

        private bool _launched;
        private bool _finishing;
        private bool _starsInitialized;
        private int _lastPct = -1;
        private double _lastFrameMs = 0.0;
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

        private UIElement CreateCornerBracket(HorizontalAlignment hAlign, VerticalAlignment vAlign, bool flipX, bool flipY)
        {
            var g = new Grid
            {
                Width = 26,
                Height = 26,
                HorizontalAlignment = hAlign,
                VerticalAlignment = vAlign,
                Margin = new Thickness(28),
                IsHitTestVisible = false,
                RenderTransformOrigin = new Point(0.5, 0.5),
                RenderTransform = new ScaleTransform(flipX ? -1 : 1, flipY ? -1 : 1)
            };
            var stroke = new SolidColorBrush(Color.FromArgb(95, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B));
            g.Children.Add(new Border
            {
                Height = 1.5,
                Width = 22,
                Background = stroke,
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Top
            });
            g.Children.Add(new Border
            {
                Width = 1.5,
                Height = 22,
                Background = stroke,
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Top
            });
            return g;
        }

        private void BuildVisualTree()
        {
            _sceneScale = new ScaleTransform(1.0, 1.0);
            _sceneRoot = new Grid
            {
                RenderTransformOrigin = new Point(0.5, 0.5),
                RenderTransform = _sceneScale
            };

            // 1. Deep cosmic space gradient backdrop
            var bgGrad = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0),
                EndPoint = new Point(1, 1)
            };
            bgGrad.GradientStops.Add(new GradientStop(Color.FromRgb(3, 6, 16), 0.0));
            bgGrad.GradientStops.Add(new GradientStop(Color.FromRgb(7, 12, 28), 0.52));
            bgGrad.GradientStops.Add(new GradientStop(Color.FromRgb(4, 7, 17), 1.0));
            _sceneRoot.Children.Add(new Border { Background = bgGrad });

            // 2. Dual Aurora Nebula radial glows (Primary + Secondary)
            var aurora1 = new RadialGradientBrush
            {
                Center = new Point(0.32, 0.42),
                GradientOrigin = new Point(0.32, 0.42),
                RadiusX = 0.48,
                RadiusY = 0.44
            };
            aurora1.GradientStops.Add(new GradientStop(Color.FromArgb(42, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.0));
            aurora1.GradientStops.Add(new GradientStop(Color.FromArgb(0, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 1.0));
            _sceneRoot.Children.Add(new Border { Background = aurora1, IsHitTestVisible = false });

            var aurora2 = new RadialGradientBrush
            {
                Center = new Point(0.72, 0.58),
                GradientOrigin = new Point(0.72, 0.58),
                RadiusX = 0.46,
                RadiusY = 0.42
            };
            aurora2.GradientStops.Add(new GradientStop(Color.FromArgb(34, _palette.Secondary.R, _palette.Secondary.G, _palette.Secondary.B), 0.0));
            aurora2.GradientStops.Add(new GradientStop(Color.FromArgb(0, _palette.Secondary.R, _palette.Secondary.G, _palette.Secondary.B), 1.0));
            _sceneRoot.Children.Add(new Border { Background = aurora2, IsHitTestVisible = false });

            // 3. Subtle vignette for cinematic depth
            var vignette = new RadialGradientBrush
            {
                Center = new Point(0.5, 0.5),
                GradientOrigin = new Point(0.5, 0.5),
                RadiusX = 0.72,
                RadiusY = 0.72
            };
            vignette.GradientStops.Add(new GradientStop(Color.FromArgb(0, 0, 0, 0), 0.45));
            vignette.GradientStops.Add(new GradientStop(Color.FromArgb(155, 1, 3, 9), 1.0));
            _sceneRoot.Children.Add(new Border { Background = vignette, IsHitTestVisible = false });

            // 4. Parallax drifting starfield canvas
            _starCanvas = new Canvas { IsHitTestVisible = false, ClipToBounds = true };
            _sceneRoot.Children.Add(_starCanvas);

            // 5. Minimalist Aerospace HUD corner brackets + telemetry
            _sceneRoot.Children.Add(CreateCornerBracket(HorizontalAlignment.Left, VerticalAlignment.Top, false, false));
            _sceneRoot.Children.Add(CreateCornerBracket(HorizontalAlignment.Right, VerticalAlignment.Top, true, false));
            _sceneRoot.Children.Add(CreateCornerBracket(HorizontalAlignment.Left, VerticalAlignment.Bottom, false, true));
            _sceneRoot.Children.Add(CreateCornerBracket(HorizontalAlignment.Right, VerticalAlignment.Bottom, true, true));

            var topLeftHud = new StackPanel
            {
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(44, 34, 0, 0),
                IsHitTestVisible = false
            };
            topLeftHud.Children.Add(new TextBlock
            {
                Text = "CHUYẾN BAY KHỞI ĐỘNG // AGY-01",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10.5,
                Foreground = new SolidColorBrush(Color.FromArgb(165, 148, 163, 184))
            });
            _clockText = new TextBlock
            {
                Text = "T+ 00.00s  •  TRẠNG THÁI: TRỰC TUYẾN",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10,
                Foreground = new SolidColorBrush(Color.FromArgb(190, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B)),
                Margin = new Thickness(0, 3, 0, 0)
            };
            topLeftHud.Children.Add(_clockText);
            _sceneRoot.Children.Add(topLeftHud);

            var bottomLeftHud = new TextBlock
            {
                Text = "ĐỘNG CƠ GIAO DIỆN • 60/120FPS GPU",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10,
                Foreground = new SolidColorBrush(Color.FromArgb(120, 148, 163, 184)),
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Bottom,
                Margin = new Thickness(44, 0, 0, 34),
                IsHitTestVisible = false
            };
            _sceneRoot.Children.Add(bottomLeftHud);

            var bottomRightHud = new TextBlock
            {
                Text = "NHẤN ESC ĐỂ BỎ QUA",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10,
                Foreground = new SolidColorBrush(Color.FromArgb(130, 148, 163, 184)),
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Bottom,
                Margin = new Thickness(0, 0, 44, 34),
                IsHitTestVisible = false
            };
            _sceneRoot.Children.Add(bottomRightHud);

            // Top-right Skip button
            var skipBtn = new Button
            {
                Content = "BỎ QUA ▸",
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, 34, 44, 0),
                Padding = new Thickness(12, 5, 12, 5),
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 11,
                FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(Color.FromRgb(226, 232, 240)),
                Background = new SolidColorBrush(Color.FromArgb(20, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(72, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B)),
                BorderThickness = new Thickness(1),
                Cursor = Cursors.Hand
            };
            skipBtn.Click += (s, e) => CompleteAndClose(true);
            _sceneRoot.Children.Add(skipBtn);

            // 6. Centerpiece Flight Runway Layout
            var centerGrid = new Grid
            {
                HorizontalAlignment = HorizontalAlignment.Stretch,
                VerticalAlignment = VerticalAlignment.Center
            };
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(36) });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = new GridLength(28) });
            centerGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

            // Top brand & status pill
            var topStack = new StackPanel
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                Orientation = Orientation.Vertical
            };

            var titleBrush = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0),
                EndPoint = new Point(1, 0)
            };
            titleBrush.GradientStops.Add(new GradientStop(Colors.White, 0.0));
            titleBrush.GradientStops.Add(new GradientStop(Color.FromRgb(224, 242, 254), 0.55));
            titleBrush.GradientStops.Add(new GradientStop(_palette.Primary, 1.0));

            var titleText = new TextBlock
            {
                Text = "A N T I G R A V I T Y",
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 26,
                FontWeight = FontWeights.SemiBold,
                Foreground = titleBrush,
                HorizontalAlignment = HorizontalAlignment.Center,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 18,
                    ShadowDepth = 0,
                    Opacity = 0.55
                }
            };

            var statusPill = new Border
            {
                Margin = new Thickness(0, 14, 0, 0),
                Padding = new Thickness(14, 5, 14, 5),
                CornerRadius = new CornerRadius(999),
                Background = new SolidColorBrush(Color.FromArgb(28, 15, 23, 42)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(65, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B)),
                BorderThickness = new Thickness(1),
                HorizontalAlignment = HorizontalAlignment.Center
            };
            var statusRow = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            _statusDot = new Ellipse
            {
                Width = 7,
                Height = 7,
                Fill = new SolidColorBrush(_palette.Primary),
                Margin = new Thickness(0, 0, 8, 0),
                VerticalAlignment = VerticalAlignment.Center,
                Effect = new DropShadowEffect { Color = _palette.Primary, BlurRadius = 8, ShadowDepth = 0, Opacity = 0.9 }
            };
            _statusText = new TextBlock
            {
                Text = "ĐANG KHỞI TẠO HỆ THỐNG...",
                FontFamily = new FontFamily("Segoe UI"),
                FontSize = 11.5,
                FontWeight = FontWeights.Medium,
                Foreground = new SolidColorBrush(Color.FromRgb(203, 213, 225)),
                VerticalAlignment = VerticalAlignment.Center
            };
            statusRow.Children.Add(_statusDot);
            statusRow.Children.Add(_statusText);
            statusPill.Child = statusRow;

            topStack.Children.Add(titleText);
            topStack.Children.Add(statusPill);
            Grid.SetRow(topStack, 0);
            centerGrid.Children.Add(topStack);

            // Middle: 3/4 Screen Runway Track + Ticks + Beacons + Jet Contrail + Airplane
            _trackWrap = new Border
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
                Height = 62
            };

            var trackGrid = new Grid
            {
                VerticalAlignment = VerticalAlignment.Center,
                Height = 62,
                ClipToBounds = false
            };

            // Precision ruler ticks (0, 10, ..., 100)
            var tickGrid = new Grid
            {
                VerticalAlignment = VerticalAlignment.Center,
                Height = 62,
                IsHitTestVisible = false
            };
            for (int i = 0; i <= 10; i++)
            {
                bool isMajor = (i == 0 || i == 5 || i == 10);
                bool isQuarter = (i % 2 == 0);
                double frac = i / 10.0;
                var tickPanel = new StackPanel
                {
                    Orientation = Orientation.Vertical,
                    HorizontalAlignment = HorizontalAlignment.Left,
                    VerticalAlignment = VerticalAlignment.Top,
                    Margin = new Thickness(0, 38, 0, 0),
                    Tag = frac
                };
                tickPanel.Children.Add(new Border
                {
                    Width = isMajor ? 1.5 : 1.0,
                    Height = isMajor ? 8 : (isQuarter ? 5 : 3.5),
                    Background = new SolidColorBrush(Color.FromArgb(isMajor ? (byte)130 : (byte)55, 226, 232, 240)),
                    HorizontalAlignment = HorizontalAlignment.Center
                });
                if (i == 0 || i == 2 || i == 5 || i == 8 || i == 10)
                {
                    tickPanel.Children.Add(new TextBlock
                    {
                        Text = (i * 10).ToString("D2"),
                        FontFamily = new FontFamily("Consolas"),
                        FontSize = 9,
                        Foreground = new SolidColorBrush(Color.FromArgb(115, 148, 163, 184)),
                        HorizontalAlignment = HorizontalAlignment.Center,
                        Margin = new Thickness(0, 2, 0, 0)
                    });
                }
                tickGrid.Children.Add(tickPanel);
            }
            trackGrid.Children.Add(tickGrid);

            // Base runway line
            var trackBg = new Border
            {
                Height = 2.5,
                CornerRadius = new CornerRadius(2),
                Background = new SolidColorBrush(Color.FromArgb(42, 255, 255, 255)),
                VerticalAlignment = VerticalAlignment.Center
            };
            trackGrid.Children.Add(trackBg);

            // Start beacon (0%)
            var startBeacon = new Ellipse
            {
                Width = 8,
                Height = 8,
                Fill = new SolidColorBrush(_palette.Primary),
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(-4, 0, 0, 0),
                Effect = new DropShadowEffect { Color = _palette.Primary, BlurRadius = 10, ShadowDepth = 0, Opacity = 0.9 }
            };
            trackGrid.Children.Add(startBeacon);

            // Destination beacon (100%) + Shockwave ring
            _destRingScale = new ScaleTransform(0.4, 0.4);
            _destRing = new Ellipse
            {
                Width = 26,
                Height = 26,
                Stroke = new SolidColorBrush(Colors.White),
                StrokeThickness = 1.8,
                Opacity = 0.0,
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(0, 0, -13, 0),
                RenderTransformOrigin = new Point(0.5, 0.5),
                RenderTransform = _destRingScale,
                IsHitTestVisible = false
            };
            trackGrid.Children.Add(_destRing);

            _destBeacon = new Ellipse
            {
                Width = 8,
                Height = 8,
                Fill = new SolidColorBrush(Color.FromArgb(120, 226, 232, 240)),
                Stroke = new SolidColorBrush(_palette.Primary),
                StrokeThickness = 1.2,
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(0, 0, -4, 0)
            };
            trackGrid.Children.Add(_destBeacon);

            // Outer soft aurora trail fill
            _fillGlowScale = new ScaleTransform(0.0, 1.0);
            var glowFillBrush = new LinearGradientBrush { StartPoint = new Point(0, 0.5), EndPoint = new Point(1, 0.5) };
            glowFillBrush.GradientStops.Add(new GradientStop(Color.FromArgb(40, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.0));
            glowFillBrush.GradientStops.Add(new GradientStop(Color.FromArgb(165, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.72));
            glowFillBrush.GradientStops.Add(new GradientStop(Color.FromArgb(220, 255, 255, 255), 1.0));
            var fillGlowBar = new Border
            {
                Height = 7,
                CornerRadius = new CornerRadius(4),
                Background = glowFillBrush,
                VerticalAlignment = VerticalAlignment.Center,
                RenderTransformOrigin = new Point(0.0, 0.5),
                RenderTransform = _fillGlowScale,
                Opacity = 0.65,
                Effect = new BlurEffect { Radius = 6 }
            };
            trackGrid.Children.Add(fillGlowBar);

            // Crisp razor-sharp core fill bar
            _fillCoreScale = new ScaleTransform(0.0, 1.0);
            var coreBrush = new LinearGradientBrush { StartPoint = new Point(0, 0.5), EndPoint = new Point(1, 0.5) };
            coreBrush.GradientStops.Add(new GradientStop(_palette.Primary, 0.0));
            coreBrush.GradientStops.Add(new GradientStop(_palette.Secondary, 0.68));
            coreBrush.GradientStops.Add(new GradientStop(Colors.White, 1.0));
            var fillCoreBar = new Border
            {
                Height = 2.6,
                CornerRadius = new CornerRadius(2),
                Background = coreBrush,
                VerticalAlignment = VerticalAlignment.Center,
                RenderTransformOrigin = new Point(0.0, 0.5),
                RenderTransform = _fillCoreScale
            };
            trackGrid.Children.Add(fillCoreBar);

            // Airplane + Luminous Jet Exhaust Plume gliding smoothly 0% -> 100%
            _planeTranslate = new TranslateTransform(0.0, 0.0);
            var planeHost = new Grid
            {
                Width = 96,
                Height = 36,
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(-82, 0, 0, 0),
                RenderTransform = _planeTranslate,
                IsHitTestVisible = false
            };

            // Tapered luminous jet exhaust plume right behind the airplane
            var exhaustBrush = new LinearGradientBrush { StartPoint = new Point(0, 0.5), EndPoint = new Point(1, 0.5) };
            exhaustBrush.GradientStops.Add(new GradientStop(Color.FromArgb(0, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.0));
            exhaustBrush.GradientStops.Add(new GradientStop(Color.FromArgb(145, _palette.Primary.R, _palette.Primary.G, _palette.Primary.B), 0.68));
            exhaustBrush.GradientStops.Add(new GradientStop(Color.FromArgb(245, 255, 255, 255), 1.0));
            var exhaustPlume = new Border
            {
                Width = 68,
                Height = 6,
                CornerRadius = new CornerRadius(3),
                Background = exhaustBrush,
                HorizontalAlignment = HorizontalAlignment.Left,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(4, 0, 0, 0),
                Effect = new BlurEffect { Radius = 4 }
            };
            planeHost.Children.Add(exhaustPlume);

            // Crisp vector jet airplane icon
            var planePath = new System.Windows.Shapes.Path
            {
                Data = Geometry.Parse("M21.5 12c0-.95-.9-1.7-2.25-1.7h-4.6L9.4 3.2c-.25-.35-.65-.55-1.08-.55H6.9c-.4 0-.68.38-.56.76l2.35 6.89H4.8L3.1 7.95c-.18-.25-.46-.4-.77-.4H1.6c-.35 0-.6.33-.5.67L2.35 12 1.1 15.78c-.1.34.15.67.5.67h.73c.31 0 .59-.15.77-.4l1.7-2.35h3.89l-2.35 6.89c-.12.38.16.76.56.76h1.42c.43 0 .83-.2 1.08-.55l5.25-7.1h4.6c1.35 0 2.25-.75 2.25-1.7z"),
                Fill = Brushes.White,
                Stretch = Stretch.Uniform,
                Width = 28,
                Height = 28,
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Center,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 14,
                    ShadowDepth = 0,
                    Opacity = 0.95
                }
            };
            planeHost.Children.Add(planePath);
            trackGrid.Children.Add(planeHost);

            _trackWrap.Child = trackGrid;
            _trackWrap.Tag = tickGrid;
            Grid.SetRow(_trackWrap, 2);
            centerGrid.Children.Add(_trackWrap);

            // Bottom: Hero Percentage Readout
            var bottomStack = new StackPanel
            {
                HorizontalAlignment = HorizontalAlignment.Center,
                Orientation = Orientation.Vertical
            };
            _pctText = new TextBlock
            {
                Text = "0%",
                FontFamily = new FontFamily("Consolas"),
                FontSize = 34,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Color.FromRgb(248, 250, 252)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Effect = new DropShadowEffect
                {
                    Color = _palette.Primary,
                    BlurRadius = 18,
                    ShadowDepth = 0,
                    Opacity = 0.55
                }
            };
            bottomStack.Children.Add(_pctText);
            Grid.SetRow(bottomStack, 4);
            centerGrid.Children.Add(bottomStack);

            _sceneRoot.Children.Add(centerGrid);
            Content = _sceneRoot;

            SizeChanged += (s, e) => UpdateTrackWidth();
        }

        private void InitStars()
        {
            if (_starsInitialized) return;
            _starsInitialized = true;
            double w = ActualWidth > 0 ? ActualWidth : SystemParameters.PrimaryScreenWidth;
            double h = ActualHeight > 0 ? ActualHeight : SystemParameters.PrimaryScreenHeight;
            var rng = new Random(4207);

            for (int i = 0; i < 46; i++)
            {
                double size = 1.2 + rng.NextDouble() * 2.1;
                bool colored = (i % 5 == 0);
                Color c = colored ? _palette.Primary : Color.FromRgb(241, 245, 249);
                var dot = new Ellipse
                {
                    Width = size,
                    Height = size,
                    Fill = new SolidColorBrush(c),
                    IsHitTestVisible = false
                };
                double x = rng.NextDouble() * w;
                double y = rng.NextDouble() * h;
                var tt = new TranslateTransform(x, y);
                dot.RenderTransform = tt;
                _starCanvas.Children.Add(dot);

                _stars.Add(new StarDot
                {
                    Shape = dot,
                    Pos = tt,
                    X = x,
                    Y = y,
                    Speed = 14.0 + rng.NextDouble() * 44.0,
                    BaseAlpha = 0.25 + rng.NextDouble() * 0.65,
                    Phase = rng.NextDouble() * Math.PI * 2.0,
                    Freq = 1.2 + rng.NextDouble() * 2.8
                });
            }
        }

        private void UpdateTrackWidth()
        {
            double w = ActualWidth > 0 ? ActualWidth : SystemParameters.PrimaryScreenWidth;
            double trackW = Math.Max(300.0, Math.Min(1320.0, w * 0.75));
            _trackWrap.Width = trackW;

            var tickGrid = _trackWrap.Tag as Grid;
            if (tickGrid != null)
            {
                foreach (UIElement child in tickGrid.Children)
                {
                    var panel = child as FrameworkElement;
                    if (panel != null && panel.Tag is double)
                    {
                        double frac = (double)panel.Tag;
                        double x = frac * trackW;
                        panel.Margin = new Thickness(x - 8, 38, 0, 0);
                        panel.Width = 16;
                    }
                }
            }
        }

        private void OnContentRendered(object sender, EventArgs e)
        {
            UpdateTrackWidth();
            InitStars();
            _stopwatch.Start();
            _lastFrameMs = 0.0;
            CompositionTarget.Rendering += OnRenderFrame;

            if (!_previewMode && !_launched)
            {
                _launched = true;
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
            double dt = Math.Max(0.0, Math.Min(0.05, (elapsed - _lastFrameMs) / 1000.0));
            _lastFrameMs = elapsed;

            // Animate twinkling parallax starfield
            double w = ActualWidth > 0 ? ActualWidth : SystemParameters.PrimaryScreenWidth;
            double sec = elapsed / 1000.0;
            for (int i = 0; i < _stars.Count; i++)
            {
                var st = _stars[i];
                st.X -= st.Speed * dt;
                if (st.X < -6) st.X = w + 6;
                st.Pos.X = st.X;
                st.Shape.Opacity = st.BaseAlpha * (0.62 + 0.38 * Math.Sin(sec * st.Freq + st.Phase));
            }

            if (_statusDot != null)
            {
                _statusDot.Opacity = 0.55 + 0.45 * Math.Sin(sec * 6.0);
            }
            if (_clockText != null)
            {
                _clockText.Text = string.Format("T+ {0:00.00}s  •  TRẠNG THÁI: TRỰC TUYẾN", sec);
            }

            double rawT = Math.Min(1.0, elapsed / DurationMs);

            if (!_previewMode && rawT >= 0.99 && elapsed < DurationMs + MaxWaitExtraMs)
            {
                if (!Program.IsAntigravityWindowReady())
                {
                    rawT = 0.99;
                }
            }

            double trackW = _trackWrap.Width > 0 ? _trackWrap.Width : (SystemParameters.PrimaryScreenWidth * 0.75);
            _fillCoreScale.ScaleX = rawT;
            _fillGlowScale.ScaleX = rawT;
            _planeTranslate.X = rawT * trackW;

            int pct = Math.Min(100, (int)Math.Round(rawT * 100.0));
            if (pct != _lastPct)
            {
                _lastPct = pct;
                _pctText.Text = pct + "%";
                if (pct >= 100) _statusText.Text = "HOÀN TẤT • SẴN SÀNG";
                else if (pct >= 88) _statusText.Text = "SẮP HẠ CÁNH • HOÀN THIỆN...";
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

            // Arrival shockwave pulse on destination beacon
            _destBeacon.Fill = Brushes.White;
            _destRing.Opacity = 0.92;
            var ringScaleAnim = new DoubleAnimation(0.4, 3.2, new Duration(TimeSpan.FromMilliseconds(380)))
            {
                EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
            };
            var ringFadeAnim = new DoubleAnimation(0.92, 0.0, new Duration(TimeSpan.FromMilliseconds(380)));
            _destRingScale.BeginAnimation(ScaleTransform.ScaleXProperty, ringScaleAnim);
            _destRingScale.BeginAnimation(ScaleTransform.ScaleYProperty, ringScaleAnim);
            _destRing.BeginAnimation(OpacityProperty, ringFadeAnim);

            var holdTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(260) };
            holdTimer.Tick += (s, e) =>
            {
                holdTimer.Stop();
                if (!_previewMode)
                {
                    Program.BringAntigravityToFront();
                }
                var dur = new Duration(TimeSpan.FromMilliseconds(400));
                var ease = new CubicEase { EasingMode = EasingMode.EaseOut };
                var fade = new DoubleAnimation(1.0, 0.0, dur) { EasingFunction = ease };
                var zoom = new DoubleAnimation(1.0, 1.035, dur) { EasingFunction = ease };
                fade.Completed += (fs, fe) => Close();
                _sceneScale.BeginAnimation(ScaleTransform.ScaleXProperty, zoom);
                _sceneScale.BeginAnimation(ScaleTransform.ScaleYProperty, zoom);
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
                                if (proc.StartTime >= daemonScriptMtime)
                                    return;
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
