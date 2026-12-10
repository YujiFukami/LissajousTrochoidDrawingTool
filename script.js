// 表示の言語（英語版のページは <html lang="en">）。L('日本語', 'English') で文を選ぶ
const LANG = /^en/i.test(document.documentElement.lang || '') ? 'en' : 'ja';
const L = (ja, en) => (LANG === 'en' ? en : ja);

const AppConfig = {
    appName: L('曼荼羅エクストリーム', 'Mandala Extreme'),
    version: '1.7.3',
    shareUrl: L('https://mandala.softex-celware.com/', 'https://mandala.softex-celware.com/en/'),
    developerUrl: 'https://www.softex-celware.com/',
    authorHandle: '@aero_iki',
    svgNS: 'http://www.w3.org/2000/svg',
    canvas: {
        amplitudeRatio: 0.8,
        marginRatio: 0.05,
        exportWidth: 2000,
        exportHeight: 2000
    },
    defaultParams: {
        R: 9,
        r: 4,
        D: 0.71,
        N: 21,
        a: 6.911,
        b: -6.911,
        M: 344
    },
    paramIds: {
        R: { slider: 'RValue', display: 'RValueDisplay', type: 'float' },
        r: { slider: 'rValue', display: 'rValueDisplay', type: 'float' },
        D: { slider: 'DValue', display: 'DValueDisplay', type: 'float' },
        N: { slider: 'NValue', display: 'NValueDisplay', type: 'integer' },
        a: { slider: 'aValue', display: 'aValueDisplay', type: 'float' },
        b: { slider: 'bValue', display: 'bValueDisplay', type: 'float' },
        M: { slider: 'MValue', display: 'MValueDisplay', type: 'integer' }
    },
    storage: {
        parametersKey: 'savedParameters'
    },
    ui: {
        exportRetryDelay: 100,
        parameterTextRatio: 0.02
    },
    line: {
        widthScale: 20
    },
    zoom: {
        minScale: 1,
        maxScale: 100,
        zoomStep: 0.1,
        doubleTapMs: 500
    }
};

const AppState = {
    zoomScale: 1,
    viewBox: { x: 0, y: 0, width: 800, height: 800 },
    isDragging: false,
    lastPointer: null,
    lastTapTime: 0,
    drawing: null
};

const DOM = {
    canvas: null,
    svgContainer: null,
    params: {},
    colors: {},
    controls: {},
    zoom: {},

    init() {
        this.canvas = document.getElementById('lissajousCanvas');
        this.svgContainer = document.getElementById('svgContainer');

        this.params = Object.fromEntries(
            Object.entries(AppConfig.paramIds).map(([key, ids]) => [
                key,
                {
                    slider: document.getElementById(ids.slider),
                    display: document.getElementById(ids.display),
                    type: ids.type
                }
            ])
        );

        this.colors = {
            inner: document.getElementById('innerColor'),
            outer: document.getElementById('outerColor'),
            line: document.getElementById('lineColor'),
            lineWidth: document.getElementById('lineWidth'),
            lineWidthDisplay: document.getElementById('lineWidthDisplay'),
            fillMode: document.getElementById('fillMode'),
            fill: document.getElementById('fillColor'),
            fillOpacity: document.getElementById('fillOpacity'),
            fillOpacityDisplay: document.getElementById('fillOpacityDisplay'),
            lineVisible: document.getElementById('lineVisible')
        };

        this.controls = {
            printParameters: document.getElementById('print-checkbox'),
            randomizeParams: document.getElementById('randomize-parameter'),
            equalAB: document.getElementById('a-equal-b'),
            oppositeAB: document.getElementById('a-equal--b'),
            saveParams: document.getElementById('save-parameter'),
            loadParams: document.getElementById('load-parameter'),
            randomizeColors: document.getElementById('randomizeColors'),
            tweet: document.getElementById('tweetButton'),
            animation: {
                setStart: document.getElementById('set-animation-start'),
                setEnd: document.getElementById('set-animation-end'),
                restoreStart: document.getElementById('restore-animation-start'),
                restoreEnd: document.getElementById('restore-animation-end'),
                duration: document.getElementById('animation-duration'),
                play: document.getElementById('play-animation'),
                stop: document.getElementById('stop-animation'),
                progress: document.getElementById('animation-progress'),
                status: document.getElementById('animation-status')
            },
            downloads: {
                svg: document.getElementById('downloadLinkSVG'),
                jpg: document.getElementById('downloadLinkJPG'),
                png: document.getElementById('downloadLinkPNG')
            }
        };

        this.zoom = {
            in: document.getElementById('zoomIn'),
            out: document.getElementById('zoomOut'),
            reset: document.getElementById('zoomReset'),
            level: document.getElementById('zoomLevel')
        };

        this.assertRequiredElements();
    },

    assertRequiredElements() {
        const required = [
            this.canvas,
            this.svgContainer,
            this.colors.inner,
            this.colors.outer,
            this.colors.line,
            this.colors.lineWidth,
            this.controls.printParameters,
            this.controls.randomizeParams,
            this.controls.equalAB,
            this.controls.oppositeAB,
            this.controls.saveParams,
            this.controls.loadParams,
            this.controls.randomizeColors,
            this.controls.tweet,
            this.controls.animation.setStart,
            this.controls.animation.setEnd,
            this.controls.animation.restoreStart,
            this.controls.animation.restoreEnd,
            this.controls.animation.duration,
            this.controls.animation.play,
            this.controls.animation.stop,
            this.controls.animation.progress,
            this.controls.animation.status,
            this.controls.downloads.svg,
            this.controls.downloads.jpg,
            this.controls.downloads.png,
            this.zoom.in,
            this.zoom.out,
            this.zoom.reset,
            this.zoom.level,
            ...Object.values(this.params).flatMap((param) => [param.slider, param.display])
        ];

        if (required.some((element) => !element)) {
            throw new Error('Required DOM element is missing. Check index.html IDs.');
        }
    }
};

class MathUtils {
    static gcd(a, b) {
        const absA = Math.abs(a);
        const absB = Math.abs(b);
        if (!absB) return absA;
        return MathUtils.gcd(absB, absA % absB);
    }

    static lcm(a, b) {
        return Math.abs(a * b) / MathUtils.gcd(a, b);
    }

    static calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, b, M) {
        const centerX = 300;
        const centerY = 350;
        const distance = Rin / dbyr;
        const thetaStep = (2 * Math.PI * N) / M;
        const pointCount = MathUtils.getPointCount(Rout, Rin, M);
        const points = [];

        for (let i = 0; i <= pointCount + 1; i += 1) {
            const theta = thetaStep * i;
            points.push({
                x: centerX + (Rout - Rin) * Math.cos(a * theta) +
                    distance * Math.cos(((Rout - Rin) / Rin) * theta),
                y: centerY + (Rout - Rin) * Math.sin(b * theta) -
                    distance * Math.sin(((Rout - Rin) / Rin) * theta)
            });
        }

        return points;
    }

    static getPointCount(Rout, Rin, M) {
        if (!Number.isInteger(Rout) || !Number.isInteger(Rin)) {
            return M * 10;
        }

        const rotationCount = MathUtils.lcm(Rout, Rin) / Rout;
        return Math.max(M, M * rotationCount);
    }
}

class ParameterManager {
    static getCurrentParameters() {
        return Object.fromEntries(
            Object.entries(DOM.params).map(([key, param]) => [
                key,
                ParameterManager.parseValue(param.slider.value, param.type)
            ])
        );
    }

    static getCurrentDrawingState() {
        return {
            params: ParameterManager.getCurrentParameters(),
            colors: {
                inner: DOM.colors.inner.value,
                outer: DOM.colors.outer.value,
                line: DOM.colors.line.value,
                lineWidth: ParameterManager.parseValue(DOM.colors.lineWidth.value),
                fill: FillManager.get(),
                lineVisible: DOM.colors.lineVisible.checked
            }
        };
    }

    static parseValue(value, type = 'float') {
        const parsed = type === 'integer' ? parseInt(value, 10) : parseFloat(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    static syncValue(targetId, value) {
        const target = document.getElementById(targetId);
        if (target) {
            target.value = value;
        }
    }

    static syncAndDraw(targetId, value) {
        ParameterManager.syncValue(targetId, value);
        DrawingController.updateAndDraw();
    }

    static setParameter(key, value) {
        const param = DOM.params[key];
        if (!param) return;

        param.slider.value = value;
        param.display.value = value;
    }

    static setParameters(params) {
        Object.entries(params).forEach(([key, value]) => {
            if (DOM.params[key]) {
                ParameterManager.setParameter(key, value);
            }
        });
    }

    static setDrawingState(state) {
        ParameterManager.setParameters(state.params);
        if (state.colors) {
            if (state.colors.inner) DOM.colors.inner.value = state.colors.inner;
            if (state.colors.outer) DOM.colors.outer.value = state.colors.outer;
            if (state.colors.line) DOM.colors.line.value = state.colors.line;
            if (state.colors.lineWidth !== undefined) {
                const lineWidth = ParameterManager.formatDisplayNumber(state.colors.lineWidth);
                DOM.colors.lineWidth.value = lineWidth;
                DOM.colors.lineWidthDisplay.value = lineWidth;
            }
            if (state.colors.fill) FillManager.set(state.colors.fill);
            if (state.colors.lineVisible !== undefined) DOM.colors.lineVisible.checked = state.colors.lineVisible;
        }
    }

    static setInterpolatedDrawingState(state) {
        Object.entries(state.params).forEach(([key, value]) => {
            if (!DOM.params[key]) return;
            const displayValue = key === 'M'
                ? Math.round(value)
                : ParameterManager.formatDisplayNumber(value);
            DOM.params[key].display.value = displayValue;
            DOM.params[key].slider.value = displayValue;
        });

        DOM.colors.inner.value = state.colors.inner;
        DOM.colors.outer.value = state.colors.outer;
        DOM.colors.line.value = state.colors.line;
        const lineWidth = ParameterManager.formatDisplayNumber(state.colors.lineWidth);
        DOM.colors.lineWidth.value = lineWidth;
        DOM.colors.lineWidthDisplay.value = lineWidth;
        if (state.colors.fill) FillManager.set(state.colors.fill);
        if (state.colors.lineVisible !== undefined) DOM.colors.lineVisible.checked = state.colors.lineVisible;
    }

    static formatDisplayNumber(value) {
        return Number(value).toFixed(3).replace(/\.?0+$/, '');
    }

    static generateRandomParameters() {
        const circlePairs = [
            [9, 4],
            [11, 5],
            [13, 6],
            [16, 7],
            [17, 8],
            [21, 8],
            [25, 11],
            [29, 12],
            [34, 13],
            [37, 16]
        ];
        const nValues = [7, 9, 11, 13, 17, 19, 21, 23, 29, 31, 37, 41];
        const aValues = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8];
        const [R, r] = circlePairs[Math.floor(Math.random() * circlePairs.length)];
        const a = aValues[Math.floor(Math.random() * aValues.length)];
        const b = Math.random() < 0.5 ? a : -a;

        return {
            R,
            r,
            D: Number((Math.random() * 5.6 + 0.4).toFixed(2)),
            N: nValues[Math.floor(Math.random() * nValues.length)],
            a,
            b,
            M: Math.floor(Math.random() * 481) + 420
        };
    }

    static saveParameters() {
        localStorage.setItem(
            AppConfig.storage.parametersKey,
            JSON.stringify(ParameterManager.getCurrentParameters())
        );
    }

    static loadParameters() {
        const saved = localStorage.getItem(AppConfig.storage.parametersKey);
        if (!saved) return;

        try {
            ParameterManager.setParameters(JSON.parse(saved));
            DrawingController.updateAndDraw();
        } catch (error) {
            console.error('Saved parameters could not be loaded.', error);
        }
    }
}

class ColorManager {
    static palettes = [
        {
            name: 'midnightGold',
            inner: [18, 22, 46],
            outer: [3, 6, 18],
            line: [245, 204, 112]
        },
        {
            name: 'jadeSilver',
            inner: [226, 241, 231],
            outer: [24, 92, 67],
            line: [16, 30, 27]
        },
        {
            name: 'sakuraInk',
            inner: [255, 238, 245],
            outer: [88, 42, 67],
            line: [31, 24, 31]
        },
        {
            name: 'aurora',
            inner: [14, 53, 74],
            outer: [77, 17, 96],
            line: [155, 245, 219]
        },
        {
            name: 'paperVermilion',
            inner: [255, 250, 238],
            outer: [227, 190, 136],
            line: [130, 38, 29]
        },
        {
            name: 'lapis',
            inner: [220, 235, 255],
            outer: [18, 45, 114],
            line: [255, 251, 222]
        },
        {
            name: 'charcoalNeon',
            inner: [35, 36, 40],
            outer: [5, 7, 10],
            line: [113, 255, 122]
        },
        {
            name: 'sunset',
            inner: [255, 212, 149],
            outer: [88, 24, 69],
            line: [255, 255, 245]
        }
    ];

    static randomLightColor() {
        return ColorManager.randomHexColor(155, 255);
    }

    static randomDarkColor() {
        return ColorManager.randomHexColor(0, 100);
    }

    static randomHexColor(min, max) {
        const components = Array.from({ length: 3 }, () => {
            const value = Math.floor(Math.random() * (max - min + 1)) + min;
            return value.toString(16).toUpperCase().padStart(2, '0');
        });
        return `#${components.join('')}`;
    }

    static generateRandomColorScheme() {
        const palette = ColorManager.palettes[Math.floor(Math.random() * ColorManager.palettes.length)];

        return {
            inner: ColorManager.rgbToHex(ColorManager.jitterRgb(palette.inner, 18)),
            outer: ColorManager.rgbToHex(ColorManager.jitterRgb(palette.outer, 18)),
            line: ColorManager.ensureReadableLineColor(
                ColorManager.jitterRgb(palette.line, 12),
                palette.inner,
                palette.outer
            )
        };
    }

    static applyColorScheme(colors) {
        DOM.colors.inner.value = colors.inner;
        DOM.colors.outer.value = colors.outer;
        DOM.colors.line.value = colors.line;
    }

    static jitterRgb(rgb, amount) {
        return rgb.map((value) => {
            const next = value + Math.floor(Math.random() * (amount * 2 + 1)) - amount;
            return Math.max(0, Math.min(255, next));
        });
    }

    static rgbToHex(rgb) {
        return `#${rgb.map((value) => value.toString(16).toUpperCase().padStart(2, '0')).join('')}`;
    }

    static hexToRgb(hex) {
        const normalized = hex.replace('#', '');
        return [
            parseInt(normalized.slice(0, 2), 16),
            parseInt(normalized.slice(2, 4), 16),
            parseInt(normalized.slice(4, 6), 16)
        ];
    }

    static luminance(rgb) {
        const [r, g, b] = rgb.map((value) => {
            const channel = value / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    static contrastRatio(rgbA, rgbB) {
        const light = Math.max(ColorManager.luminance(rgbA), ColorManager.luminance(rgbB));
        const dark = Math.min(ColorManager.luminance(rgbA), ColorManager.luminance(rgbB));
        return (light + 0.05) / (dark + 0.05);
    }

    static ensureReadableLineColor(lineRgb, innerRgb, outerRgb) {
        const contrast = Math.min(
            ColorManager.contrastRatio(lineRgb, innerRgb),
            ColorManager.contrastRatio(lineRgb, outerRgb)
        );

        if (contrast >= 3) {
            return ColorManager.rgbToHex(lineRgb);
        }

        const backgroundIsDark = (ColorManager.luminance(innerRgb) + ColorManager.luminance(outerRgb)) / 2 < 0.45;
        return backgroundIsDark ? '#F7F4E8' : '#171717';
    }

    static getReadableTextColors(backgroundHex) {
        const backgroundRgb = ColorManager.hexToRgb(backgroundHex);
        const useLightText = ColorManager.luminance(backgroundRgb) < 0.45;
        return {
            fill: useLightText ? '#F7F4E8' : '#111111',
            stroke: useLightText ? '#111111' : '#FFFFFF'
        };
    }

    static isValidHex(value) {
        return /^#?[0-9a-fA-F]{6}$/.test(value);
    }

    static normalizeHex(value) {
        return `#${value.replace('#', '').toUpperCase()}`;
    }
}

class UrlStateManager {
    static numericKeys = Object.keys(AppConfig.paramIds);
    static colorKeys = ['inner', 'outer', 'line'];

    static readFromUrl() {
        const searchParams = new URLSearchParams(window.location.search);
        const params = {};
        const colors = {};

        UrlStateManager.numericKeys.forEach((key) => {
            if (!searchParams.has(key)) return;
            const type = AppConfig.paramIds[key].type;
            const value = ParameterManager.parseValue(searchParams.get(key), type);
            if (Number.isFinite(value)) {
                params[key] = value;
            }
        });

        UrlStateManager.colorKeys.forEach((key) => {
            const value = searchParams.get(key);
            if (value && ColorManager.isValidHex(value)) {
                colors[key] = ColorManager.normalizeHex(value);
            }
        });

        const lineWidth = searchParams.get('lw');
        if (lineWidth !== null) {
            const parsedLineWidth = ParameterManager.parseValue(lineWidth);
            if (Number.isFinite(parsedLineWidth) && parsedLineWidth > 0) {
                colors.lineWidth = parsedLineWidth;
            }
        }

        const fillMode = searchParams.get('fill');
        if (FillManager.modes.includes(fillMode)) {
            const fill = { mode: fillMode };
            const fillColor = searchParams.get('fc');
            if (fillColor && ColorManager.isValidHex(fillColor)) fill.color = ColorManager.normalizeHex(fillColor);
            if (searchParams.has('fo')) fill.opacity = ParameterManager.parseValue(searchParams.get('fo'));
            FillManager.set(fill);
        }

        if (searchParams.has('ln')) {
            DOM.colors.lineVisible.checked = searchParams.get('ln') !== '0';
        }

        if (searchParams.has('print')) {
            DOM.controls.printParameters.checked = searchParams.get('print') !== '0';
        }

        if (Object.keys(params).length > 0) {
            ParameterManager.setParameters(params);
        }

        if (Object.keys(colors).length > 0) {
            UrlStateManager.applyColors(colors);
        }
    }

    static applyColors(colors) {
        if (colors.inner) DOM.colors.inner.value = colors.inner;
        if (colors.outer) DOM.colors.outer.value = colors.outer;
        if (colors.line) DOM.colors.line.value = colors.line;
        if (colors.lineWidth) {
            DOM.colors.lineWidth.value = colors.lineWidth;
            DOM.colors.lineWidthDisplay.value = colors.lineWidth;
        }
    }

    static buildUrl(baseUrl = window.location.href) {
        const url = new URL(baseUrl, window.location.origin);
        const params = ParameterManager.getCurrentParameters();

        url.search = '';
        Object.entries(params).forEach(([key, value]) => {
            url.searchParams.set(key, UrlStateManager.formatNumber(value));
        });
        url.searchParams.set('inner', DOM.colors.inner.value.replace('#', ''));
        url.searchParams.set('outer', DOM.colors.outer.value.replace('#', ''));
        url.searchParams.set('line', DOM.colors.line.value.replace('#', ''));
        url.searchParams.set('lw', UrlStateManager.formatNumber(ParameterManager.parseValue(DOM.colors.lineWidth.value)));
        const fill = FillManager.get();
        if (fill.mode !== 'none') {
            url.searchParams.set('fill', fill.mode);
            url.searchParams.set('fc', fill.color.replace('#', ''));
            url.searchParams.set('fo', UrlStateManager.formatNumber(fill.opacity));
        }
        if (!DOM.colors.lineVisible.checked) {
            url.searchParams.set('ln', '0');
        }
        url.searchParams.set('print', DOM.controls.printParameters.checked ? '1' : '0');

        return url.toString();
    }

    // アドレス欄は書き換えない（v1.7.2 から）。今の模様の URL は、共有するときにだけ作る

    static buildShareUrl() {
        return UrlStateManager.buildUrl(AppConfig.shareUrl);
    }

    static formatNumber(value) {
        return Number(value).toFixed(4).replace(/\.?0+$/, '');
    }
}

// 塗りつぶしの設定（塗り方・色・濃さ）
class FillManager {
    static modes = ['none', 'evenodd'];

    static get() {
        const mode = FillManager.modes.includes(DOM.colors.fillMode.value) ? DOM.colors.fillMode.value : 'none';
        const opacity = Math.max(0, Math.min(100, ParameterManager.parseValue(DOM.colors.fillOpacity.value)));
        return { mode, color: DOM.colors.fill.value, opacity };
    }

    static set(fill) {
        if (!fill) return;
        if (FillManager.modes.includes(fill.mode)) DOM.colors.fillMode.value = fill.mode;
        if (fill.color) DOM.colors.fill.value = fill.color;
        if (fill.opacity !== undefined && Number.isFinite(fill.opacity)) {
            const opacity = String(Math.round(Math.max(0, Math.min(100, fill.opacity))));
            DOM.colors.fillOpacity.value = opacity;
            DOM.colors.fillOpacityDisplay.value = opacity;
        }
    }

    // 描き方のボタン（線のみ／塗りつぶし（線あり）／塗りつぶし（線なし））
    static setupButtons() {
        document.querySelectorAll('.fill-style-button').forEach((button) => {
            button.addEventListener('click', () => {
                DOM.colors.fillMode.value = button.dataset.fill;
                DOM.colors.lineVisible.checked = button.dataset.line === '1';
                DrawingController.updateAndDraw();
            });
        });

        // 線のみのときに塗り色・濃さを触ったら、塗りつぶし（線あり）に切り替える
        const switchToFill = () => {
            if (DOM.colors.fillMode.value === 'none') {
                DOM.colors.fillMode.value = 'evenodd';
                DOM.colors.lineVisible.checked = true;
            }
        };
        [DOM.colors.fill, DOM.colors.fillOpacity, DOM.colors.fillOpacityDisplay].forEach((input) => {
            input.addEventListener('input', switchToFill, true);
        });
    }

    // 線を描くか（塗りつぶしなしのときは、線を消すと何も描かれないので必ず描く）
    static isLineVisible() {
        return DOM.colors.lineVisible.checked || FillManager.get().mode === 'none';
    }

    // 今の描き方のボタンを選んだ見た目にする
    static syncButtons() {
        const fill = DOM.colors.fillMode.value === 'evenodd' ? 'evenodd' : 'none';
        const line = DOM.colors.lineVisible.checked ? '1' : '0';
        // 線のみ＋線なしは描く物が無いので「線のみ」として扱う
        const effectiveLine = fill === 'none' ? '1' : line;
        document.querySelectorAll('.fill-style-button').forEach((button) => {
            const active = button.dataset.fill === fill && button.dataset.line === effectiveLine;
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        document.querySelectorAll('.fill-setting').forEach((element) => {
            element.classList.toggle('is-inactive', fill === 'none');
        });
    }

    // 色おまかせ：線の色と外側の色の中間を少しずらした色にする（塗り方と濃さは変えない）。
    // 明るい内側・暗い外側のどちらの上でも、線とも背景とも見分けがつきやすい。
    static randomizeColor() {
        const line = ColorManager.hexToRgb(DOM.colors.line.value);
        const outer = ColorManager.hexToRgb(DOM.colors.outer.value);
        const mixed = line.map((value, index) => Math.round(value * 0.55 + outer[index] * 0.45));
        DOM.colors.fill.value = ColorManager.rgbToHex(ColorManager.jitterRgb(mixed, 25));
    }
}

class SVGRenderer {
    static draw(params, options = {}) {
        const previousZoom = ZoomPanManager.captureState();
        const shouldPreserveView = options.preserveView !== false && Boolean(previousZoom);
        const points = MathUtils.calculateLissajousTrochoid(
            params.R,
            params.r,
            params.D,
            params.N,
            params.a,
            params.b,
            params.M
        );
        const bounds = SVGRenderer.calculateBounds(points);
        const dimensions = SVGRenderer.calculateDimensions(bounds);
        const svg = SVGRenderer.createSVG(dimensions);

        SVGRenderer.drawBackground(svg, dimensions);
        SVGRenderer.drawFill(svg, points, dimensions);
        if (FillManager.isLineVisible()) {
            SVGRenderer.drawCurve(svg, points, dimensions);
        }

        const printText = DOM.controls.printParameters.checked
            ? SVGRenderer.drawParameterText(svg, dimensions, params)
            : null;

        // 画面には Canvas で描く（細い線が重なるほど濃くなる）。SVG は保存用に手元に持つだけ。
        AppState.drawing = {
            svg,
            dimensions,
            points: SVGRenderer.toScreenPoints(points, dimensions),
            colors: {
                inner: DOM.colors.inner.value,
                outer: DOM.colors.outer.value,
                line: DOM.colors.line.value
            },
            lineCssWidth: SVGRenderer.resolveStrokeWidth(ParameterManager.parseValue(DOM.colors.lineWidth.value)),
            fill: FillManager.get(),
            lineVisible: FillManager.isLineVisible(),
            printText
        };

        FillManager.syncButtons();
        CanvasRenderer.ensureViewCanvas();
        ZoomPanManager.initialize(svg, {
            preserveView: shouldPreserveView,
            previousZoom
        });
        CanvasRenderer.renderView();
    }

    static toScreenPoints(points, dimensions) {
        const screenPoints = new Float64Array(points.length * 2);
        points.forEach((point, index) => {
            screenPoints[index * 2] = point.x * dimensions.scale + dimensions.offsetX;
            screenPoints[index * 2 + 1] = point.y * dimensions.scale + dimensions.offsetY;
        });
        return screenPoints;
    }

    static calculateBounds(points) {
        return points.reduce((bounds, point) => ({
            minX: Math.min(bounds.minX, point.x),
            maxX: Math.max(bounds.maxX, point.x),
            minY: Math.min(bounds.minY, point.y),
            maxY: Math.max(bounds.maxY, point.y)
        }), {
            minX: Infinity,
            maxX: -Infinity,
            minY: Infinity,
            maxY: -Infinity
        });
    }

    static calculateDimensions(bounds) {
        const width = DOM.canvas.width;
        const height = DOM.canvas.height;
        const margin = AppConfig.canvas.marginRatio;
        const rangeX = Math.max(bounds.maxX - bounds.minX, 1);
        const rangeY = Math.max(bounds.maxY - bounds.minY, 1);
        const scale = Math.min(
            (width * (1 - 2 * margin)) / rangeX,
            (height * (1 - 2 * margin)) / rangeY
        );

        return {
            width,
            height,
            scale,
            offsetX: width * margin - bounds.minX * scale,
            offsetY: height * margin - bounds.minY * scale
        };
    }

    static createSVG(dimensions) {
        const svg = document.createElementNS(AppConfig.svgNS, 'svg');
        svg.setAttribute('id', 'lissajous-svg');
        svg.setAttribute('width', dimensions.width);
        svg.setAttribute('height', dimensions.height);
        svg.setAttribute('viewBox', `0 0 ${dimensions.width} ${dimensions.height}`);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', L('リサージュとトロコイド曲線の描画', 'Lissajous and trochoid curve drawing'));
        return svg;
    }

    static drawBackground(svg, dimensions) {
        const defs = document.createElementNS(AppConfig.svgNS, 'defs');
        const gradient = document.createElementNS(AppConfig.svgNS, 'radialGradient');
        gradient.setAttribute('id', 'backgroundRadialGradient');
        gradient.setAttribute('cx', '50%');
        gradient.setAttribute('cy', '50%');
        gradient.setAttribute('r', '50%');

        const inner = document.createElementNS(AppConfig.svgNS, 'stop');
        inner.setAttribute('offset', '0%');
        inner.setAttribute('stop-color', DOM.colors.inner.value);

        const outer = document.createElementNS(AppConfig.svgNS, 'stop');
        outer.setAttribute('offset', '100%');
        outer.setAttribute('stop-color', DOM.colors.outer.value);

        gradient.append(inner, outer);
        defs.appendChild(gradient);
        svg.appendChild(defs);

        const background = document.createElementNS(AppConfig.svgNS, 'rect');
        background.setAttribute('width', dimensions.width);
        background.setAttribute('height', dimensions.height);
        background.setAttribute('fill', 'url(#backgroundRadialGradient)');

        const border = document.createElementNS(AppConfig.svgNS, 'rect');
        border.setAttribute('width', dimensions.width);
        border.setAttribute('height', dimensions.height);
        border.setAttribute('fill', 'none');
        border.setAttribute('stroke', '#000');
        border.setAttribute('stroke-width', '2');

        svg.append(background, border);
    }

    // 塗りつぶし（線の下に敷く）。polygon は最後の点から始点へ自動で閉じる
    static drawFill(svg, points, dimensions) {
        const fill = FillManager.get();
        if (fill.mode === 'none' || fill.opacity <= 0) return;

        const polygon = document.createElementNS(AppConfig.svgNS, 'polygon');
        polygon.setAttribute('points', points
            .map((point) => `${point.x * dimensions.scale + dimensions.offsetX},${point.y * dimensions.scale + dimensions.offsetY}`)
            .join(' '));
        polygon.setAttribute('fill', fill.color);
        polygon.setAttribute('fill-rule', fill.mode);
        polygon.setAttribute('fill-opacity', String(fill.opacity / 100));
        polygon.setAttribute('stroke', 'none');
        svg.appendChild(polygon);
    }

    static drawCurve(svg, points, dimensions) {
        const pathData = points
            .map((point) => {
                const x = point.x * dimensions.scale + dimensions.offsetX;
                const y = point.y * dimensions.scale + dimensions.offsetY;
                return `${x},${y}`;
            })
            .join(' ');

        const path = document.createElementNS(AppConfig.svgNS, 'polyline');
        path.setAttribute('points', pathData);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', DOM.colors.line.value);
        path.setAttribute(
            'stroke-width',
            SVGRenderer.resolveStrokeWidth(ParameterManager.parseValue(DOM.colors.lineWidth.value))
        );
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.appendChild(path);
    }

    // 線太さの設定値をCSSピクセル幅へ変換する。
    // v1.5.0 から下限は設けない（1ピクセル未満の線は Canvas で薄く描き、重なるほど濃くなる）。
    static resolveStrokeWidth(lineWidth) {
        return Math.max(lineWidth, 0) * AppConfig.line.widthScale;
    }

    static drawParameterText(svg, dimensions, params) {
        const text = document.createElementNS(AppConfig.svgNS, 'text');
        const textColors = ColorManager.getReadableTextColors(DOM.colors.outer.value);
        text.setAttribute('x', dimensions.width - 10);
        text.setAttribute('y', dimensions.height - 10);
        text.setAttribute('font-size', dimensions.height * AppConfig.ui.parameterTextRatio);
        text.setAttribute('text-anchor', 'end');
        text.setAttribute('fill', textColors.fill);
        text.setAttribute('stroke', textColors.stroke);
        text.setAttribute('stroke-width', '0.8');
        text.setAttribute('paint-order', 'stroke');
        text.textContent = `R:${params.R}, r:${params.r}, D:${params.D}, N:${params.N}, a:${params.a}, b:${params.b}, M:${params.M}, X:${AppConfig.authorHandle}`;
        svg.appendChild(text);
        return { content: text.textContent, colors: textColors };
    }
}

// 画面と画像（PNG/JPG）の描画。曲線を1区間ずつ描くので、細い線は重なった所ほど濃くなる。
class CanvasRenderer {
    static pendingFrame = null;

    static ensureViewCanvas() {
        let canvas = document.getElementById('lissajous-view');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'lissajous-view';
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', L('リサージュとトロコイド曲線の描画', 'Lissajous and trochoid curve drawing'));
            DOM.svgContainer.replaceChildren(canvas);
        }
        return canvas;
    }

    static getViewCanvas() {
        return document.getElementById('lissajous-view');
    }

    static requestRender() {
        if (CanvasRenderer.pendingFrame !== null) return;
        CanvasRenderer.pendingFrame = requestAnimationFrame(() => {
            CanvasRenderer.pendingFrame = null;
            CanvasRenderer.renderView();
        });
    }

    static renderView() {
        if (CanvasRenderer.pendingFrame !== null) {
            cancelAnimationFrame(CanvasRenderer.pendingFrame);
            CanvasRenderer.pendingFrame = null;
        }
        const drawing = AppState.drawing;
        const canvas = CanvasRenderer.getViewCanvas();
        if (!drawing || !canvas) return;

        const rect = canvas.getBoundingClientRect();
        const cssWidth = rect.width || drawing.dimensions.width;
        const cssHeight = rect.height || drawing.dimensions.height;
        const devicePixelRatio = window.devicePixelRatio || 1;
        const pixelWidth = Math.max(1, Math.round(cssWidth * devicePixelRatio));
        const pixelHeight = Math.max(1, Math.round(cssHeight * devicePixelRatio));
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

        CanvasRenderer.paint(canvas.getContext('2d'), drawing, {
            pixelWidth,
            pixelHeight,
            linePixelWidth: drawing.lineCssWidth * devicePixelRatio
        });
    }

    // 今の表示範囲を、指定した大きさの画像に描く（PNG/JPG の保存用）。
    // 線の太さは、画面で見えている太さと同じ割合にする。
    static renderToCanvas(width, height, targetCanvas = null) {
        const drawing = AppState.drawing;
        const canvas = targetCanvas || document.createElement('canvas');
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        if (!drawing) return canvas;

        const view = CanvasRenderer.getViewCanvas();
        const viewCssWidth = (view && view.getBoundingClientRect().width) || drawing.dimensions.width;
        CanvasRenderer.paint(canvas.getContext('2d'), drawing, {
            pixelWidth: width,
            pixelHeight: height,
            linePixelWidth: drawing.lineCssWidth * (width / viewCssWidth)
        });
        return canvas;
    }

    static paint(ctx, drawing, { pixelWidth, pixelHeight, linePixelWidth }) {
        const { width, height } = drawing.dimensions;
        const visibleWidth = AppState.viewBox.width / AppState.zoomScale;
        const visibleHeight = AppState.viewBox.height / AppState.zoomScale;
        // SVG の viewBox と同じく、縦横の小さい方に合わせて中央に置く
        const k = Math.min(pixelWidth / visibleWidth, pixelHeight / visibleHeight);
        const originX = (pixelWidth - visibleWidth * k) / 2 - AppState.viewBox.x * k;
        const originY = (pixelHeight - visibleHeight * k) / 2 - AppState.viewBox.y * k;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pixelWidth, pixelHeight);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, pixelWidth, pixelHeight);
        ctx.setTransform(k, 0, 0, k, originX, originY);

        // 背景（中心から外へのグラデーション）
        const radius = Math.min(width, height) / 2;
        const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, radius);
        gradient.addColorStop(0, drawing.colors.inner);
        gradient.addColorStop(1, drawing.colors.outer);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        CanvasRenderer.fillCurve(ctx, drawing.points, drawing.fill);
        if (drawing.lineVisible) {
            CanvasRenderer.strokeSegments(ctx, drawing.points, drawing.colors.line, linePixelWidth / k);
        }

        // 枠
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, width, height);

        if (drawing.printText) {
            const fontSize = height * AppConfig.ui.parameterTextRatio;
            const fontFamily = getComputedStyle(DOM.svgContainer).fontFamily || 'sans-serif';
            ctx.font = `${fontSize}px ${fontFamily}`;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'alphabetic';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = drawing.printText.colors.stroke;
            ctx.strokeText(drawing.printText.content, width - 10, height - 10);
            ctx.fillStyle = drawing.printText.colors.fill;
            ctx.fillText(drawing.printText.content, width - 10, height - 10);
        }

        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // 曲線全体を1つの図形として塗る（最後の点から始点へ線を足して閉じる）
    static fillCurve(ctx, points, fill) {
        if (!fill || fill.mode === 'none' || !(fill.opacity > 0) || points.length < 6) return;

        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) {
            ctx.lineTo(points[i], points[i + 1]);
        }
        ctx.closePath();
        ctx.save();
        ctx.globalAlpha = Math.min(fill.opacity, 100) / 100;
        ctx.fillStyle = fill.color;
        ctx.fill(fill.mode);
        ctx.restore();
    }

    // 1区間ずつ別々に描く。1本のパスにまとめると重なっても濃くならないため。
    static strokeSegments(ctx, points, color, lineWidth) {
        if (!(lineWidth > 0) || points.length < 4) return;

        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 2; i < points.length; i += 2) {
            ctx.beginPath();
            ctx.moveTo(points[i - 2], points[i - 1]);
            ctx.lineTo(points[i], points[i + 1]);
            ctx.stroke();
        }
    }
}

class AnimationManager {
    static startState = null;
    static endState = null;
    static frameId = null;
    static startedAt = 0;
    static progress = 0;

    static setStart() {
        AnimationManager.stop(false);
        AnimationManager.startState = ParameterManager.getCurrentDrawingState();
        AnimationManager.progress = 0;
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus();
    }

    static setEnd() {
        AnimationManager.stop(false);
        AnimationManager.endState = ParameterManager.getCurrentDrawingState();
        AnimationManager.progress = 1;
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus();
    }

    static restoreStart() {
        AnimationManager.restoreState(AnimationManager.startState, 0, L('開始状態に戻しました', 'Back to start'));
    }

    static restoreEnd() {
        AnimationManager.restoreState(AnimationManager.endState, 1, L('終了状態に戻しました', 'Back to end'));
    }

    static restoreState(state, progress, message) {
        if (!state) {
            AnimationManager.updateStatus(L('状態が未設定です', 'Not set yet'));
            return;
        }

        AnimationManager.stop(false);
        AnimationManager.progress = progress;
        ParameterManager.setDrawingState(state);
        DrawingController.updateAndDraw();
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus(message);
    }

    static play() {
        if (!AnimationManager.startState || !AnimationManager.endState) {
            AnimationManager.updateStatus(L('開始と終了を設定してください', 'Set a start and an end first'));
            return;
        }

        AnimationManager.stop(false);
        if (AnimationManager.progress >= 1) {
            AnimationManager.progress = 0;
        }
        AnimationManager.startedAt = performance.now() - (AnimationManager.getDurationMs() * AnimationManager.progress);
        AnimationManager.tick(performance.now());
    }

    static stop(updateStatus = true) {
        if (AnimationManager.frameId !== null) {
            cancelAnimationFrame(AnimationManager.frameId);
            AnimationManager.frameId = null;
        }
        if (updateStatus) {
            AnimationManager.updateStatus();
        }
    }

    static tick(now) {
        const duration = AnimationManager.getDurationMs();
        const progress = Math.min((now - AnimationManager.startedAt) / duration, 1);

        AnimationManager.applyProgress(progress, `${L('再生中', 'Playing')} ${Math.round(progress * 100)}%`);

        if (progress < 1) {
            AnimationManager.frameId = requestAnimationFrame((timestamp) => AnimationManager.tick(timestamp));
            return;
        }

        AnimationManager.frameId = null;
        AnimationManager.progress = 1;
        ParameterManager.setDrawingState(AnimationManager.endState);
        SVGRenderer.draw(ParameterManager.getCurrentParameters(), { preserveView: true });
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus(L('完了', 'Done'));
    }

    static scrub(value) {
        if (!AnimationManager.startState || !AnimationManager.endState) {
            AnimationManager.updateStatus(L('開始と終了を設定してください', 'Set a start and an end first'));
            AnimationManager.updateProgressControl();
            return;
        }

        AnimationManager.stop(false);
        const progress = Math.max(0, Math.min(1, Number(value) / 100));
        AnimationManager.applyProgress(progress, `${L('位置', 'Position')} ${Math.round(progress * 100)}%`);
    }

    static applyProgress(progress, statusText = '') {
        AnimationManager.progress = progress;
        const state = AnimationManager.interpolateState(
            AnimationManager.startState,
            AnimationManager.endState,
            progress
        );

        ParameterManager.setInterpolatedDrawingState(state);
        SVGRenderer.draw({
            ...state.params,
            M: Math.round(state.params.M)
        }, { preserveView: true });
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus(statusText);
    }

    static getDurationMs() {
        const seconds = ParameterManager.parseValue(DOM.controls.animation.duration.value);
        return Math.max(0.5, seconds || 5) * 1000;
    }

    static interpolateState(start, end, progress) {
        const params = {};
        Object.keys(AppConfig.paramIds).forEach((key) => {
            params[key] = AnimationManager.lerp(start.params[key], end.params[key], progress);
        });

        return {
            params,
            colors: {
                inner: AnimationManager.interpolateHex(start.colors.inner, end.colors.inner, progress),
                outer: AnimationManager.interpolateHex(start.colors.outer, end.colors.outer, progress),
                line: AnimationManager.interpolateHex(start.colors.line, end.colors.line, progress),
                lineWidth: AnimationManager.lerp(start.colors.lineWidth, end.colors.lineWidth, progress),
                fill: AnimationManager.interpolateFill(start.colors.fill, end.colors.fill, progress),
                lineVisible: progress < 0.5 ? start.colors.lineVisible : end.colors.lineVisible
            }
        };
    }

    // 塗り：色と濃さはなめらかに変え、塗り方は途中で切り替える。片方が「なし」なら濃さ 0 から／0 へ
    static interpolateFill(start, end, progress) {
        if (!start || !end) return start || end;
        if (start.mode === 'none' && end.mode === 'none') return start;
        const startOpacity = start.mode === 'none' ? 0 : start.opacity;
        const endOpacity = end.mode === 'none' ? 0 : end.opacity;
        return {
            mode: start.mode === 'none' ? end.mode : (end.mode === 'none' || progress < 0.5 ? start.mode : end.mode),
            color: AnimationManager.interpolateHex(start.color, end.color, progress),
            opacity: AnimationManager.lerp(startOpacity, endOpacity, progress)
        };
    }

    static interpolateHex(startHex, endHex, progress) {
        const start = ColorManager.hexToRgb(startHex);
        const end = ColorManager.hexToRgb(endHex);
        return ColorManager.rgbToHex(start.map((value, index) => (
            Math.round(AnimationManager.lerp(value, end[index], progress))
        )));
    }

    static lerp(start, end, progress) {
        return start + (end - start) * progress;
    }

    static updateStatus(extraText = '') {
        const startText = AnimationManager.startState ? L('設定済み', 'set') : L('未設定', 'not set');
        const endText = AnimationManager.endState ? L('設定済み', 'set') : L('未設定', 'not set');
        const fullText = `${L('開始', 'Start')}: ${startText} / ${L('終了', 'End')}: ${endText}${extraText ? ` / ${extraText}` : ''}`;
        // 設定済みかどうかはボタンのチェックで分かるので、直前の操作の結果があればそれだけを短く出す
        DOM.controls.animation.status.textContent = extraText || `${L('開始', 'Start')}: ${startText} / ${L('終了', 'End')}: ${endText}`;
        DOM.controls.animation.status.title = fullText;
        // 設定済みのボタンに印を付ける
        DOM.controls.animation.setStart.classList.toggle('is-set', Boolean(AnimationManager.startState));
        DOM.controls.animation.setEnd.classList.toggle('is-set', Boolean(AnimationManager.endState));
    }

    static updateProgressControl() {
        DOM.controls.animation.progress.value = Math.round(AnimationManager.progress * 100);
        const percent = document.getElementById('animation-percent');
        if (percent) percent.textContent = `${Math.round(AnimationManager.progress * 100)}%`;
    }
}

class ZoomPanManager {
    static captureState() {
        if (!AppState.drawing) return null;

        return {
            zoomScale: AppState.zoomScale,
            viewBox: { ...AppState.viewBox }
        };
    }

    static initialize(svg, options = {}) {
        const width = Number(svg.getAttribute('width'));
        const height = Number(svg.getAttribute('height'));

        if (options.preserveView && options.previousZoom) {
            AppState.zoomScale = Math.max(
                AppConfig.zoom.minScale,
                Math.min(AppConfig.zoom.maxScale, options.previousZoom.zoomScale)
            );
            AppState.viewBox = {
                x: options.previousZoom.viewBox.x,
                y: options.previousZoom.viewBox.y,
                width,
                height
            };
            ZoomPanManager.clampViewBox();
            ZoomPanManager.updateSVGViewBox();
            ZoomPanManager.updateZoomLabel();
            return;
        }

        AppState.zoomScale = 1;
        AppState.viewBox = {
            x: 0,
            y: 0,
            width,
            height
        };
        ZoomPanManager.updateSVGViewBox();
        ZoomPanManager.updateZoomLabel();
    }

    static setZoom(newScale, clientX = null, clientY = null) {
        const view = CanvasRenderer.getViewCanvas();
        if (!view || !AppState.drawing) return;

        const oldScale = AppState.zoomScale;
        const nextScale = Math.max(
            AppConfig.zoom.minScale,
            Math.min(AppConfig.zoom.maxScale, newScale)
        );

        if (oldScale !== nextScale) {
            const rect = view.getBoundingClientRect();
            // ボタンで拡大縮小したときは、表示の中心を軸にする
            if (clientX === null || clientY === null) {
                clientX = rect.left + rect.width / 2;
                clientY = rect.top + rect.height / 2;
            }
            const visibleWidth = AppState.viewBox.width / oldScale;
            const visibleHeight = AppState.viewBox.height / oldScale;
            const pointerX = AppState.viewBox.x + ((clientX - rect.left) / rect.width) * visibleWidth;
            const pointerY = AppState.viewBox.y + ((clientY - rect.top) / rect.height) * visibleHeight;
            const ratio = nextScale / oldScale;

            AppState.viewBox.x = pointerX - (pointerX - AppState.viewBox.x) / ratio;
            AppState.viewBox.y = pointerY - (pointerY - AppState.viewBox.y) / ratio;
        }

        AppState.zoomScale = nextScale;
        ZoomPanManager.clampViewBox();
        ZoomPanManager.updateSVGViewBox();
        ZoomPanManager.updateZoomLabel();
    }

    static pan(deltaX, deltaY) {
        const view = CanvasRenderer.getViewCanvas();
        if (!view || !AppState.drawing) return;

        const rect = view.getBoundingClientRect();
        AppState.viewBox.x -= (deltaX / rect.width) * (AppState.viewBox.width / AppState.zoomScale);
        AppState.viewBox.y -= (deltaY / rect.height) * (AppState.viewBox.height / AppState.zoomScale);
        ZoomPanManager.clampViewBox();
        ZoomPanManager.updateSVGViewBox();
    }

    // 表示範囲が作図範囲（viewBox全体）の外へ出ないように位置を丸める。
    static clampViewBox() {
        const maxX = Math.max(AppState.viewBox.width * (1 - 1 / AppState.zoomScale), 0);
        const maxY = Math.max(AppState.viewBox.height * (1 - 1 / AppState.zoomScale), 0);
        AppState.viewBox.x = Math.min(Math.max(AppState.viewBox.x, 0), maxX);
        AppState.viewBox.y = Math.min(Math.max(AppState.viewBox.y, 0), maxY);
    }

    static reset() {
        AppState.zoomScale = 1;
        AppState.viewBox.x = 0;
        AppState.viewBox.y = 0;
        ZoomPanManager.updateSVGViewBox();
        ZoomPanManager.updateZoomLabel();
    }

    // 表示範囲を保存用の SVG に写し、画面の Canvas を描き直す（次のフレームでまとめて1回）
    static updateSVGViewBox() {
        if (!AppState.drawing) return;

        AppState.drawing.svg.setAttribute(
            'viewBox',
            `${AppState.viewBox.x} ${AppState.viewBox.y} ${AppState.viewBox.width / AppState.zoomScale} ${AppState.viewBox.height / AppState.zoomScale}`
        );
        CanvasRenderer.requestRender();
    }

    static updateZoomLabel() {
        DOM.zoom.level.textContent = `${Math.round(AppState.zoomScale * 100)}%`;
    }

    static getTouchDistance(touch1, touch2) {
        return Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
    }
}

// 共有のメニュー（X・Facebook・画像つきで共有・リンクのコピー）。
// 今の模様の URL（?R=…）は、ここで共有するときにだけ作る。
// Instagram・TikTok には Web から直接投稿する入口が無いので、スマホの共有メニュー（Web Share API）で画像や動画を渡す。
class ShareManager {
    static shareText() {
        return L(
            `${AppConfig.appName}で模様を描きました。\n#曼荼羅エクストリーム`,
            `I made this pattern with ${AppConfig.appName}, a free online spirograph & mandala generator.\n#MandalaExtreme #spirograph`
        );
    }

    // 画像のファイルを渡せる共有の仕組みがあるか（スマホ・Windows の Chrome/Edge など）
    static canShareFiles(type = 'image/png', name = 'test.png') {
        try {
            const file = new File([new Uint8Array(1)], name, { type });
            return !!(navigator.canShare && navigator.canShare({ files: [file] }));
        } catch (error) {
            return false;
        }
    }

    static buildMenu() {
        const menu = document.createElement('div');
        menu.id = 'share-menu';
        menu.className = 'share-menu';
        menu.setAttribute('role', 'menu');
        menu.hidden = true;
        const xLogo = '<svg class="x-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
        const items = [
            { act: 'x', html: `${xLogo}<span>${L('X にポスト', 'Post on X')}</span>` },
            { act: 'facebook', html: `<i class="fab fa-facebook" aria-hidden="true"></i><span>${L('Facebook でシェア', 'Share on Facebook')}</span>` },
            { act: 'native', html: `<i class="fas fa-image" aria-hidden="true"></i><span>${L('画像つきで共有（Instagram・TikTok・LINE など）', 'Share with image (Instagram, TikTok…)')}</span>`, needsFiles: true },
            { act: 'copy', html: `<i class="fas fa-link" aria-hidden="true"></i><span>${L('リンクをコピー', 'Copy link')}</span>` }
        ];
        items.forEach((item) => {
            if (item.needsFiles && !ShareManager.canShareFiles()) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'share-menu-item';
            button.setAttribute('role', 'menuitem');
            button.dataset.act = item.act;
            button.innerHTML = item.html;
            button.addEventListener('click', () => ShareManager.run(item.act, button));
            menu.appendChild(button);
        });
        const note = document.createElement('p');
        note.className = 'share-menu-note';
        note.textContent = ShareManager.canShareFiles()
            ? L('X・Facebook には、模様のリンクが付きます。画像も付けたいときは「画像つきで共有」か、PNG を保存して投稿してください。',
                'X and Facebook get a link to this pattern. To post the picture too, use "Share with image" or save a PNG and attach it.')
            : L('X・Facebook には、模様のリンクが付きます。Instagram・TikTok は、PNG か動画を保存してから、それぞれのアプリで投稿してください（スマホでは「画像つきで共有」が出ます）。',
                'X and Facebook get a link to this pattern. For Instagram or TikTok, save a PNG or video and post it from the app (on a phone you also get "Share with image").');
        menu.appendChild(note);
        document.body.appendChild(menu);
        document.addEventListener('pointerdown', (event) => {
            if (menu.hidden) return;
            if (menu.contains(event.target) || DOM.controls.tweet.contains(event.target)) return;
            ShareManager.close();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !menu.hidden) ShareManager.close();
        });
        window.addEventListener('resize', () => ShareManager.close());
        return menu;
    }

    static toggle() {
        const menu = document.getElementById('share-menu') || ShareManager.buildMenu();
        if (!menu.hidden) {
            ShareManager.close();
            return;
        }
        menu.hidden = false;
        DOM.controls.tweet.setAttribute('aria-expanded', 'true');
        // 画像は開いたときに先に作っておく（押してから作ると、スマホが「ボタンを押した操作」と見なさず共有を断ることがある）
        ShareManager.preparedImage = ShareManager.canShareFiles() ? ShareManager.makeImageFile() : null;
        // ボタンのすぐ下に出す（下が足りなければ上に）
        const rect = DOM.controls.tweet.getBoundingClientRect();
        const width = menu.offsetWidth;
        const height = menu.offsetHeight;
        const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
        const below = rect.bottom + 6;
        const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, rect.top - height - 6);
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
        const first = menu.querySelector('.share-menu-item');
        if (first) first.focus();
    }

    static async makeImageFile() {
        const canvas = CanvasRenderer.renderToCanvas(1080, 1080);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        return new File([blob], `${FileExportManager.generateFilename()}.png`, { type: 'image/png' });
    }

    // 作った動画を、スマホの共有メニュー（TikTok・Instagram など）へ渡す
    static async shareVideo(file) {
        try {
            await navigator.share({ files: [file], title: AppConfig.appName, text: `${ShareManager.shareText()}
${UrlStateManager.buildShareUrl()}` });
        } catch (error) {
            if (error && error.name !== 'AbortError') console.error(error);
        }
    }

    static close() {
        const menu = document.getElementById('share-menu');
        if (menu) menu.hidden = true;
        DOM.controls.tweet.setAttribute('aria-expanded', 'false');
    }

    static async run(act, button) {
        const url = UrlStateManager.buildShareUrl();
        const text = ShareManager.shareText();
        if (act === 'x') {
            window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
            ShareManager.close();
        } else if (act === 'facebook') {
            window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
            ShareManager.close();
        } else if (act === 'copy') {
            try {
                await navigator.clipboard.writeText(url);
                ShareManager.flash(button, L('コピーしました', 'Copied'));
            } catch (error) {
                window.prompt(L('このリンクをコピーしてください', 'Copy this link'), url);
            }
        } else if (act === 'native') {
            try {
                const file = await (ShareManager.preparedImage || ShareManager.makeImageFile());
                ShareManager.close();
                await navigator.share({ files: [file], title: AppConfig.appName, text: `${text}\n${url}` });
            } catch (error) {
                if (error && error.name === 'AbortError') return; // 共有の画面を閉じただけ
                console.error(error);
                window.alert(L('共有できませんでした。PNG を保存してから投稿してください。', 'Could not share. Please save a PNG and post it.'));
            }
        }
    }

    static flash(button, message) {
        const label = button.querySelector('span');
        if (!label) return;
        const before = label.textContent;
        label.textContent = message;
        setTimeout(() => { label.textContent = before; }, 1500);
    }
}

class FileExportManager {
    static generateFilename() {
        const params = ParameterManager.getCurrentParameters();
        return `R${params.R}_r${params.r}_D${params.D}_N${params.N}_a${params.a}_b${params.b}_M${params.M}`;
    }

    static async prepareDownload(format) {
        if (!AppState.drawing) {
            DrawingController.updateAndDraw();
            await new Promise((resolve) => setTimeout(resolve, AppConfig.ui.exportRetryDelay));
            return FileExportManager.prepareDownload(format);
        }

        const link = DOM.controls.downloads[format];
        if (format === 'svg') {
            FileExportManager.prepareSVG(AppState.drawing.svg, link);
            return;
        }

        FileExportManager.prepareRaster(link, format);
    }

    static prepareSVG(svg, link) {
        const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
            type: 'image/svg+xml;charset=utf-8'
        });
        link.href = URL.createObjectURL(blob);
        link.download = `${FileExportManager.generateFilename()}.svg`;
    }

    // 画面と同じ描き方（1区間ずつ・重なるほど濃く）で、今の表示範囲を 2000px の画像にする
    static prepareRaster(link, format) {
        const canvas = CanvasRenderer.renderToCanvas(
            AppConfig.canvas.exportWidth,
            AppConfig.canvas.exportHeight
        );
        const mimeType = format === 'jpg' ? 'image/jpeg' : `image/${format}`;
        link.href = canvas.toDataURL(mimeType, 1.0);
        link.download = `${FileExportManager.generateFilename()}.${format}`;
    }

    static triggerDownload(link) {
        if (!link.href) return;

        const anchor = document.createElement('a');
        anchor.href = link.href;
        anchor.download = link.download;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
    }
}

// アニメーション（開始→終了）を MP4 の動画にして保存する。
// 1コマずつ描いて WebCodecs で圧縮するので、模様が重くてもコマは飛ばない（作るのに時間がかかるだけ）。
class VideoExportManager {
    static size = 1080;
    static fps = 30;
    static bitrate = 12_000_000;
    static running = false;
    static cancelled = false;
    static muxerPromise = null;

    static loadMuxer() {
        if (window.Mp4Muxer) return Promise.resolve(window.Mp4Muxer);
        if (!VideoExportManager.muxerPromise) {
            VideoExportManager.muxerPromise = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = (LANG === 'en' ? '../' : '') + 'vendor/mp4-muxer.js';
                script.onload = () => resolve(window.Mp4Muxer);
                script.onerror = () => {
                    VideoExportManager.muxerPromise = null;
                    reject(new Error(L('動画の部品を読み込めませんでした', 'Could not load the video component.')));
                };
                document.head.appendChild(script);
            });
        }
        return VideoExportManager.muxerPromise;
    }

    // 使える圧縮の形を選ぶ（H.264 を優先。X などにそのまま載せられるため）
    static async pickCodec(width, height) {
        const candidates = [
            { encoder: 'avc1.640032', muxer: 'avc' },
            { encoder: 'avc1.4d0032', muxer: 'avc' },
            { encoder: 'avc1.42e032', muxer: 'avc' },
            { encoder: 'vp09.00.40.08', muxer: 'vp9' }
        ];
        for (const candidate of candidates) {
            const config = {
                codec: candidate.encoder,
                width,
                height,
                bitrate: VideoExportManager.bitrate,
                framerate: VideoExportManager.fps
            };
            if (candidate.muxer === 'avc') config.avc = { format: 'avc' };
            try {
                const support = await VideoEncoder.isConfigSupported(config);
                if (support.supported) return { config, muxerCodec: candidate.muxer };
            } catch (error) {
                // 次の候補へ
            }
        }
        return null;
    }

    static showDialog(text, { cancellable = false, closable = false, shareFile = null } = {}) {
        let dialog = document.getElementById('video-export-dialog');
        if (!dialog) {
            dialog = document.createElement('div');
            dialog.id = 'video-export-dialog';
            dialog.className = 'video-export-dialog';
            dialog.setAttribute('role', 'status');
            dialog.innerHTML = '<div class="video-export-box"><p class="video-export-text"></p>'
                + '<div class="video-export-bar"><span></span></div>'
                + '<button type="button" class="video-export-cancel">' + L('やめる', 'Cancel') + '</button>'
                + '<button type="button" class="video-export-share">' + L('動画を共有（TikTok・Instagram など）', 'Share video (TikTok, Instagram…)') + '</button>'
                + '<button type="button" class="video-export-close">' + L('閉じる', 'Close') + '</button></div>';
            dialog.querySelector('.video-export-cancel').addEventListener('click', () => {
                VideoExportManager.cancelled = true;
            });
            dialog.querySelector('.video-export-share').addEventListener('click', () => {
                if (VideoExportManager.lastFile) ShareManager.shareVideo(VideoExportManager.lastFile);
            });
            dialog.querySelector('.video-export-close').addEventListener('click', () => {
                dialog.hidden = true;
            });
            document.body.appendChild(dialog);
        }
        dialog.hidden = false;
        dialog.querySelector('.video-export-text').textContent = text;
        dialog.querySelector('.video-export-cancel').hidden = !cancellable;
        dialog.querySelector('.video-export-close').hidden = !closable;
        VideoExportManager.lastFile = shareFile;
        dialog.querySelector('.video-export-share').hidden = !shareFile;
        dialog.querySelector('.video-export-bar').hidden = !cancellable;
        return dialog;
    }

    static setProgress(ratio) {
        const bar = document.querySelector('#video-export-dialog .video-export-bar span');
        if (bar) bar.style.width = `${Math.round(ratio * 100)}%`;
    }

    static hideDialog() {
        const dialog = document.getElementById('video-export-dialog');
        if (dialog) dialog.hidden = true;
    }

    static async export() {
        if (VideoExportManager.running) return;
        if (!AnimationManager.startState || !AnimationManager.endState) {
            VideoExportManager.showDialog(L('動画にするには、先に「アニメーション」の「開始に設定」と「終了に設定」で、始まりと終わりの模様を決めてください。', 'To make a video, first choose the start and end patterns with "Set start" and "Set end" under Animation.'), { closable: true });
            return;
        }
        if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
            VideoExportManager.showDialog(L('このブラウザでは動画を作れません。パソコンの Chrome か Edge で開いてお試しください。', 'This browser cannot make videos. Please try Chrome or Edge on a computer.'), { closable: true });
            return;
        }

        VideoExportManager.running = true;
        VideoExportManager.cancelled = false;
        AnimationManager.stop(false);

        // 終わったら、押す前の模様と位置に戻す
        const before = ParameterManager.getCurrentDrawingState();
        const beforeProgress = AnimationManager.progress;
        const size = VideoExportManager.size;
        const fps = VideoExportManager.fps;
        const frameCount = Math.max(2, Math.round(AnimationManager.getDurationMs() / 1000 * fps) + 1);
        const filename = `${FileExportManager.generateFilename()}_anime.mp4`;
        let encoder = null;

        try {
            VideoExportManager.showDialog(L('動画を作る準備をしています…', 'Preparing the video…'), { cancellable: true });
            const [Mp4Muxer, codec] = await Promise.all([
                VideoExportManager.loadMuxer(),
                VideoExportManager.pickCodec(size, size)
            ]);
            if (!codec) throw new Error(L('このブラウザでは MP4 の動画を作れません。パソコンの Chrome か Edge でお試しください。', 'This browser cannot make MP4 videos. Please try Chrome or Edge on a computer.'));

            const muxer = new Mp4Muxer.Muxer({
                target: new Mp4Muxer.ArrayBufferTarget(),
                video: { codec: codec.muxerCodec, width: size, height: size, frameRate: fps },
                fastStart: 'in-memory'
            });
            let encodeError = null;
            encoder = new VideoEncoder({
                output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
                error: (error) => { encodeError = error; }
            });
            encoder.configure(codec.config);

            const canvas = document.createElement('canvas');
            const frameDuration = 1_000_000 / fps;
            for (let i = 0; i < frameCount; i += 1) {
                if (VideoExportManager.cancelled) throw new Error('cancelled');
                if (encodeError) throw encodeError;

                const progress = i / (frameCount - 1);
                AnimationManager.applyProgress(progress, `${L('動画を作成中', 'Rendering')} ${Math.round(progress * 100)}%`);
                CanvasRenderer.renderToCanvas(size, size, canvas);
                const frame = new VideoFrame(canvas, { timestamp: Math.round(i * frameDuration), duration: Math.round(frameDuration) });
                encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
                frame.close();

                VideoExportManager.showDialog(L(`動画を作っています… ${i + 1} / ${frameCount} コマ`, `Rendering… frame ${i + 1} / ${frameCount}`), { cancellable: true });
                VideoExportManager.setProgress((i + 1) / frameCount);
                // 画面の表示と「やめる」を受け付けるため、1コマごとに手を離す。圧縮が追いつくまで待つ
                do {
                    await new Promise((resolve) => setTimeout(resolve, 0));
                } while (encoder.encodeQueueSize > 4 && !encodeError);
            }

            await encoder.flush();
            if (encodeError) throw encodeError;
            muxer.finalize();

            const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = filename;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60_000);

            const seconds = ((frameCount - 1) / fps).toFixed(1);
            const videoFile = new File([blob], filename, { type: 'video/mp4' });
            const shareFile = ShareManager.canShareFiles('video/mp4', 'test.mp4') ? videoFile : null;
            const megabytes = (blob.size / 1024 / 1024).toFixed(1);
            VideoExportManager.showDialog(L(`動画を保存しました（${size}×${size}・${seconds}秒・${megabytes}MB）。ダウンロードのフォルダを見てください。`, `Video saved (${size}×${size}, ${seconds} s, ${megabytes} MB). Check your downloads folder.`), { closable: true, shareFile });
        } catch (error) {
            if (error && error.message === 'cancelled') {
                VideoExportManager.hideDialog();
            } else {
                console.error(error);
                VideoExportManager.showDialog(`${L('動画を作れませんでした。', 'Could not make the video. ')}${error && error.message ? error.message : ''}`, { closable: true });
            }
        } finally {
            if (encoder && encoder.state !== 'closed') {
                try { encoder.close(); } catch (error) { /* 閉じ済み */ }
            }
            ParameterManager.setDrawingState(before);
            SVGRenderer.draw(ParameterManager.getCurrentParameters(), { preserveView: true });
            AnimationManager.progress = beforeProgress;
            AnimationManager.updateProgressControl();
            AnimationManager.updateStatus();
                VideoExportManager.running = false;
        }
    }
}

// おまかせ再生：全画面で、模様をゆっくり動かし続ける（待合室などで流しておく用）。
//
// 動かし方の考え方
// - 場面ごとに N・M・a と b（a=b か a=-b。絶対値は一定）を決め、場面の中では変えない。50 秒ごとに次の場面へ溶けるように切り替える。
// - 動かすのは R・r・D。点の数は場面の始めに作図画面と同じ決め方で決めて固定する（M×10 だと線が混みすぎて輪が塗りつぶしになる）。
// - 点が多い場面ほど線を細くする（細い線は薄く描かれ、重なった所が濃くなるので濃淡が見える）。
// - 点の位置は cos(a·θ) と cos((R−r)/r·θ) で決まり、θ は曲線の終わりで 20πN（数千ラジアン）になる。
//   そのため (R−r)/r はほんの少し動かすだけで終わりの方の線が大きく動く。
//   「いちばん速く動く点でも 1 秒に V ラジアンまで」になるよう、動かす幅を θ の最大値で割って決める。
// - 全体の大きさ r と、2つの円の比（r/D と R−r の比）は、動かしても形がなめらかに変わるだけなので大きめに動かす。
// - 色は、場面の色の色合い（hue）をゆっくり回す。白・黒・灰色は回しても変わらない。
class AutoShowManager {
    static speeds = { slow: 0.45, normal: 1, fast: 2 };
    static phaseSpeed = 0.9;      // V：いちばん速い点の位相の速さ（ラジアン/秒、ふつうの速さのとき）
    static sceneSeconds = 50;
    static fadeSeconds = 4;
    static el = null;
    static running = false;
    static paused = false;
    static speedKey = 'normal';
    static scene = null;
    static nextScene = null;
    static fade = 0;
    static sceneClock = 0;
    static lastNow = 0;
    static frameId = null;
    static hideTimer = null;
    static buffer = null;
    static lineScale = 1;
    static mode = 'fullscreen';   // 'fullscreen'：全画面／'inline'：作図画面の左の図の中で動かす
    static inlineCanvas = null;
    static panelClock = 0;

    // 操作のボタン（全画面と、図の下の小さなバーで同じ物を使う）
    static barButtons() {
        return `
                <button type="button" data-act="pause" title="${L('一時停止（スペース）', 'Pause (Space)')}"><i class="fas fa-pause"></i><span>${L('一時停止', 'Pause')}</span></button>
                <button type="button" data-act="next" title="${L('次の模様へ（→）', 'Next pattern (→)')}"><i class="fas fa-forward"></i><span>${L('次の模様', 'Next')}</span></button>
                <span class="auto-show-speed" role="group" aria-label="${L('速さ', 'Speed')}">
                    <button type="button" data-speed="slow">${L('ゆっくり', 'Slow')}</button>
                    <button type="button" data-speed="normal">${L('ふつう', 'Normal')}</button>
                    <button type="button" data-speed="fast">${L('はやい', 'Fast')}</button>
                </span>
                <button type="button" data-act="close" title="${L('終わる（Esc）', 'Exit (Esc)')}"><i class="fas fa-xmark"></i><span>${L('終了', 'Exit')}</span></button>`;
    }

    static onBarClick(event) {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.speed) AutoShowManager.setSpeed(button.dataset.speed);
        if (button.dataset.act === 'pause') AutoShowManager.togglePause();
        if (button.dataset.act === 'next') AutoShowManager.startNextScene();
        if (button.dataset.act === 'close') AutoShowManager.close();
        if (AutoShowManager.mode === 'fullscreen') AutoShowManager.showBar();
    }

    static allBars() {
        return [AutoShowManager.el, document.getElementById('inline-show-bar')].filter(Boolean);
    }

    static get canvas() {
        return AutoShowManager.mode === 'inline'
            ? AutoShowManager.inlineCanvas
            : AutoShowManager.el.querySelector('canvas');
    }

    static hslToHex([h, s, l]) {
        const hue = ((h % 360) + 360) % 360;
        const sat = s / 100;
        const lig = l / 100;
        const k = (n) => (n + hue / 30) % 12;
        const a = sat * Math.min(lig, 1 - lig);
        const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return ColorManager.rgbToHex([f(0), f(8), f(4)].map((v) => Math.round(v * 255)));
    }

    // 今見えている模様（切り替えの途中なら、半分を過ぎた方）の数値と色
    static currentState() {
        const scene = AutoShowManager.nextScene && AutoShowManager.fade >= 0.5
            ? AutoShowManager.nextScene
            : AutoShowManager.scene;
        const params = AutoShowManager.paramsAt(scene);
        const shift = scene.hueSpeed * scene.time;
        const hex = (hsl) => AutoShowManager.hslToHex([hsl[0] + shift, hsl[1], hsl[2]]);
        return {
            params,
            colors: {
                inner: hex(scene.palette.inner),
                outer: hex(scene.palette.outer),
                line: hex(scene.palette.line),
                fill: {
                    mode: scene.palette.fillOpacity > 0 ? 'evenodd' : 'none',
                    color: hex(scene.palette.fill),
                    opacity: scene.palette.fillOpacity > 0 ? scene.palette.fillOpacity * 100 : undefined
                },
                lineVisible: scene.palette.lineVisible
            }
        };
    }

    // 図の中で動かしている間、右の操作パネルの数値と色も一緒に動かす
    static updatePanel() {
        const state = AutoShowManager.currentState();
        Object.entries(state.params).forEach(([key, value]) => {
            if (!DOM.params[key]) return;
            const shown = key === 'M' || key === 'N' ? String(Math.round(value)) : ParameterManager.formatDisplayNumber(value);
            DOM.params[key].display.value = shown;
            DOM.params[key].slider.value = shown;
        });
        DOM.colors.inner.value = state.colors.inner;
        DOM.colors.outer.value = state.colors.outer;
        DOM.colors.line.value = state.colors.line;
    }

    // 図の中のおまかせ再生を止めたら、始める前の模様に戻す。
    // （動いている模様は R・r が小数で、点の数・線の太さも場面ごとに決めているので、作図画面にそのまま写すと形が変わってしまう）
    static restoreDrawing() {
        if (!AutoShowManager.savedState) return;
        ParameterManager.setDrawingState(AutoShowManager.savedState);
        AutoShowManager.savedState = null;
        FillManager.syncButtons();
        DrawingController.updateAndDraw();
    }

    // 決まった種から同じ乱数が出る（試すとき同じ動きを再現できるように）
    static makeRandom(seed) {
        let state = seed >>> 0;
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // ゆっくり揺れる値（-1〜1）。周期の違う2つの波を重ね、繰り返しが目立たないようにする
    static makeWave(random, minPeriod, maxPeriod) {
        const f1 = 1 / (minPeriod + random() * (maxPeriod - minPeriod));
        const f2 = f1 * (1.618 + random() * 0.5);
        const p1 = random() * Math.PI * 2;
        const p2 = random() * Math.PI * 2;
        return {
            value: (t) => 0.6 * Math.sin(2 * Math.PI * f1 * t + p1) + 0.4 * Math.sin(2 * Math.PI * f2 * t + p2),
            maxRate: 2 * Math.PI * (0.6 * f1 + 0.4 * f2) // 値の変わる速さの上限（1 秒あたり）
        };
    }

    static hexToHsl(hex) {
        const [r, g, b] = ColorManager.hexToRgb(hex).map((v) => v / 255);
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const l = (max + min) / 2;
        if (max === min) return [0, 0, l * 100];
        const d = max - min;
        const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        let h;
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        return [h * 60, s * 100, l * 100];
    }

    static hsl([h, s, l]) {
        return `hsl(${((h % 360) + 360) % 360}, ${s}%, ${l}%)`;
    }

    static makeScene(random, fromCurrent = false) {
        let base;
        let palette;
        if (fromCurrent) {
            // 最初の場面は、今の作図画面の模様と色から始める
            const params = ParameterManager.getCurrentParameters();
            const fill = FillManager.get();
            base = { ...params };
            palette = {
                inner: AutoShowManager.hexToHsl(DOM.colors.inner.value),
                outer: AutoShowManager.hexToHsl(DOM.colors.outer.value),
                line: AutoShowManager.hexToHsl(DOM.colors.line.value),
                fill: AutoShowManager.hexToHsl(fill.color),
                fillOpacity: fill.mode === 'none' ? 0 : fill.opacity / 100,
                lineVisible: FillManager.isLineVisible()
            };
        } else {
            const saved = Math.random;
            Math.random = random;
            try {
                base = ParameterManager.generateRandomParameters();
            } finally {
                Math.random = saved;
            }
            const hue = random() * 360;
            const dark = random() < 0.65;
            const withFill = random() < 0.4;
            palette = dark
                ? {
                    inner: [hue + 25, 45, 17],
                    outer: [hue, 55, 5],
                    line: [hue + 150 + random() * 60, 75, 76],
                    fill: [hue + 90, 65, 50],
                    fillOpacity: withFill ? 0.32 : 0,
                    lineVisible: true
                }
                : {
                    inner: [hue, 45, 97],
                    outer: [hue + 20, 45, 80],
                    line: [hue + 180 + random() * 60, 60, 22],
                    fill: [hue + 90, 60, 60],
                    fillOpacity: withFill ? 0.35 : 0,
                    lineVisible: true
                };
        }

        const N = Math.max(1, Math.round(base.N));
        const M = Math.max(10, Math.round(base.M));
        const r0 = Math.max(0.5, Math.abs(base.r));
        const k0 = (base.R - base.r) / r0;                       // (R−r)/r
        const safeK = Math.abs(k0) < 0.05 ? 0.05 : k0;
        const D0 = Math.max(0.05, Math.abs(base.D));
        // (r/D) と (R−r) の比。新しい場面では、細い輪〜花びらのような形まで散らばるように選ぶ
        const q0 = fromCurrent ? 1 / (D0 * Math.abs(safeK)) : Math.exp(Math.log(0.3) + random() * (Math.log(1.8) - Math.log(0.3)));
        const a0 = Math.abs(base.a) || 1;
        const sign = base.b < 0 === base.a < 0 ? 1 : -1;         // b = a か b = −a か
        // 点の数は作図画面と同じ決め方（R・r が整数なら曲線がちょうど閉じる周回数、そうでなければ M×10）。
        // 場面の中では変えない（途中で点の数が跳ぶと模様が急に変わるため）
        const count = MathUtils.getPointCount(base.R, base.r, M) + 2;
        const thetaMax = (2 * Math.PI * N / M) * count;

        const waves = {
            k: AutoShowManager.makeWave(random, 22, 45),
            a: AutoShowManager.makeWave(random, 22, 45),
            q: AutoShowManager.makeWave(random, 18, 40),
            s: AutoShowManager.makeWave(random, 40, 80)
        };
        const V = AutoShowManager.phaseSpeed;
        return {
            N, M, sign, r0, k0: safeK, q0, a0,
            amp: {
                k: V / (thetaMax * waves.k.maxRate),
                a: 0,                                            // a と b は絶対値を一定に（場面の中で動かさない）
                q: 0.45,
                s: 0.15
            },
            waves,
            palette,
            hueSpeed: fromCurrent ? 0 : 360 / 240,               // 4 分で色合いが一回り
            spin: (random() < 0.5 ? -1 : 1) * (2 * Math.PI / 300),   // 5 分で一回り
            time: 0,
            count,
            points: new Float64Array(count * 2),
            // 点が多い場面ほど線を細くする（細い線は薄く描かれ、重なった所が濃くなるので、模様の濃淡が見える）
            lineFactor: fromCurrent ? 1 : Math.min(1, Math.max(0.15, Math.pow(1500 / count, 0.8))),
            radius: 0
        };
    }

    static paramsAt(scene) {
        const t = scene.time;
        const k = scene.k0 + scene.amp.k * scene.waves.k.value(t);
        const a = scene.a0 + scene.amp.a * scene.waves.a.value(t);
        const q = scene.q0 * Math.exp(scene.amp.q * scene.waves.q.value(t));
        const r = scene.r0 * Math.exp(scene.amp.s * scene.waves.s.value(t));
        return {
            R: r * (1 + k),
            r,
            D: 1 / (q * Math.abs(k)),
            N: scene.N,
            a,
            b: scene.sign * a,
            M: scene.M
        };
    }

    // 作図画面と同じ式で点を計算する（点の数は場面の始めに決めた数で固定）
    static computePoints(scene, params) {
        const { R, r, D, N, a, b, M } = params;
        const distance = r / D;
        const amp = R - r;
        const ratio = (R - r) / r;
        const step = (2 * Math.PI * N) / M;
        const count = scene.count;
        const out = scene.points;
        let maxR2 = 0;
        for (let i = 0; i < count; i += 1) {
            const theta = step * i;
            const x = amp * Math.cos(a * theta) + distance * Math.cos(ratio * theta);
            const y = amp * Math.sin(b * theta) - distance * Math.sin(ratio * theta);
            out[i * 2] = x;
            out[i * 2 + 1] = y;
            const r2 = x * x + y * y;
            if (r2 > maxR2) maxR2 = r2;
        }
        return Math.sqrt(maxR2);
    }

    static colorsAt(scene) {
        const shift = scene.hueSpeed * scene.time;
        const rotate = ([h, s, l]) => [h + shift, s, l];
        return {
            inner: AutoShowManager.hsl(rotate(scene.palette.inner)),
            outer: AutoShowManager.hsl(rotate(scene.palette.outer)),
            line: AutoShowManager.hsl(rotate(scene.palette.line)),
            fill: AutoShowManager.hsl(rotate(scene.palette.fill))
        };
    }

    static paintScene(ctx, width, height, scene) {
        const params = AutoShowManager.paramsAt(scene);
        const radius = AutoShowManager.computePoints(scene, params);
        // 大きさは少しずつ追いかける（いちばん外の点が入れ替わっても、拡大率が跳ねないように）
        scene.radius = scene.radius ? scene.radius + (radius - scene.radius) * 0.08 : radius;
        const colors = AutoShowManager.colorsAt(scene);
        const scale = (Math.min(width, height) * 0.47) / Math.max(scene.radius, 1e-6);
        const angle = scene.spin * scene.time;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.6);
        gradient.addColorStop(0, colors.inner);
        gradient.addColorStop(1, colors.outer);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        const cos = Math.cos(angle) * scale;
        const sin = Math.sin(angle) * scale;
        ctx.setTransform(cos, sin, -sin, cos, width / 2, height / 2);
        const fill = scene.palette.fillOpacity > 0
            ? { mode: 'evenodd', color: colors.fill, opacity: scene.palette.fillOpacity * 100 }
            : null;
        CanvasRenderer.fillCurve(ctx, scene.points, fill);
        if (scene.palette.lineVisible) {
            CanvasRenderer.strokeSegments(ctx, scene.points, colors.line, (AutoShowManager.lineScale * scene.lineFactor) / scale);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    static build() {
        if (AutoShowManager.el) return AutoShowManager.el;
        const el = document.createElement('div');
        el.id = 'auto-show';
        el.className = 'auto-show';
        el.hidden = true;
        el.innerHTML = `
            <canvas class="auto-show-canvas" aria-label="${L('おまかせ再生の模様', 'Auto Show pattern')}"></canvas>
            <div class="auto-show-brand">${L('曼荼羅エクストリーム', 'Mandala Extreme')}　mandala.softex-celware.com</div>
            <div class="auto-show-bar" role="toolbar" aria-label="${L('おまかせ再生の操作', 'Auto Show controls')}">${AutoShowManager.barButtons()}
            </div>`;
        document.body.appendChild(el);

        el.addEventListener('click', (event) => AutoShowManager.onBarClick(event));
        el.addEventListener('pointermove', () => AutoShowManager.showBar());

        // 図の下（拡大・縮小の右）の小さな操作バー
        const inlineBar = document.getElementById('inline-show-bar');
        if (inlineBar) {
            inlineBar.setAttribute('role', 'toolbar');
            inlineBar.setAttribute('aria-label', L('おまかせ再生の操作', 'Auto Show controls'));
            inlineBar.innerHTML = AutoShowManager.barButtons();
            inlineBar.addEventListener('click', (event) => AutoShowManager.onBarClick(event));
        }
        // 図の中で動かしている間に、右の操作パネルを触ったら止める（始める前の模様に戻り、そこから続けて触れる）
        const panel = document.querySelector('.control-container');
        if (panel) {
            panel.addEventListener('pointerdown', (event) => {
                if (!AutoShowManager.running || AutoShowManager.mode !== 'inline') return;
                if (event.target.closest('#auto-show-button, #auto-show-full-button')) return;
                AutoShowManager.close();
            }, true);
        }

        document.addEventListener('keydown', (event) => {
            if (!AutoShowManager.running) return;
            if (AutoShowManager.mode === 'inline' && event.target.closest && event.target.closest('input, textarea, select')) return;
            if (event.key === 'Escape') AutoShowManager.close();
            else if (event.key === ' ') { event.preventDefault(); AutoShowManager.togglePause(); }
            else if (event.key === 'ArrowRight') AutoShowManager.startNextScene();
            else return;
            AutoShowManager.showBar();
        });
        document.addEventListener('fullscreenchange', () => {
            // Esc などで全画面が解けたら、おまかせ再生も終わる
            if (AutoShowManager.running && !document.fullscreenElement && AutoShowManager.wasFullscreen) {
                AutoShowManager.close();
            }
        });
        window.addEventListener('resize', () => {
            if (AutoShowManager.running) AutoShowManager.resize();
        });
        AutoShowManager.el = el;
        return el;
    }

    static open(options = {}) {
        const el = AutoShowManager.build();
        AnimationManager.stop(false);
        const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
        AutoShowManager.random = AutoShowManager.makeRandom(seed);
        AutoShowManager.scene = AutoShowManager.makeScene(AutoShowManager.random, options.fromCurrent !== false);
        AutoShowManager.nextScene = null;
        AutoShowManager.fade = 0;
        AutoShowManager.sceneClock = 0;
        AutoShowManager.paused = false;
        AutoShowManager.wasFullscreen = false;
        AutoShowManager.panelClock = 0;
        AutoShowManager.mode = options.inline ? 'inline' : 'fullscreen';
        if (AutoShowManager.mode === 'inline') {
            AutoShowManager.savedState = ParameterManager.getCurrentDrawingState();
            // 左の図の上に、同じ大きさのキャンバスを重ねて動かす
            const canvas = AutoShowManager.inlineCanvas || document.createElement('canvas');
            canvas.className = 'inline-show-canvas';
            canvas.setAttribute('aria-label', L('おまかせ再生の模様', 'Auto Show pattern'));
            AutoShowManager.inlineCanvas = canvas;
            DOM.svgContainer.appendChild(canvas);
            DOM.svgContainer.classList.add('is-inline-show');
            const bar = document.getElementById('inline-show-bar');
            if (bar) bar.hidden = false;
            const button = document.getElementById('auto-show-button');
            if (button) button.setAttribute('aria-pressed', 'true');
        } else {
            el.hidden = false;
            document.body.classList.add('is-auto-show');
        }
        AutoShowManager.setSpeed(AutoShowManager.speedKey);
        AutoShowManager.updatePauseButton();
        AutoShowManager.resize();
        AutoShowManager.running = true;

        if (AutoShowManager.mode === 'fullscreen' && options.fullscreen !== false && el.requestFullscreen) {
            el.requestFullscreen()
                .then(() => { AutoShowManager.wasFullscreen = true; })
                .catch(() => { /* 全画面にできなくても、画面いっぱいの表示で続ける */ });
        }
        if (AutoShowManager.mode === 'fullscreen') AutoShowManager.showBar();
        AutoShowManager.lastNow = performance.now();
        if (options.manual) return;   // 試すとき：自分で step() を呼ぶ
        AutoShowManager.frameId = requestAnimationFrame((now) => AutoShowManager.loop(now));
    }

    static close() {
        if (!AutoShowManager.running) return;
        AutoShowManager.running = false;
        if (AutoShowManager.frameId !== null) cancelAnimationFrame(AutoShowManager.frameId);
        AutoShowManager.frameId = null;
        clearTimeout(AutoShowManager.hideTimer);
        if (AutoShowManager.mode === 'inline') {
            if (AutoShowManager.inlineCanvas) AutoShowManager.inlineCanvas.remove();
            DOM.svgContainer.classList.remove('is-inline-show');
            const bar = document.getElementById('inline-show-bar');
            if (bar) bar.hidden = true;
            const button = document.getElementById('auto-show-button');
            if (button) button.setAttribute('aria-pressed', 'false');
            AutoShowManager.restoreDrawing();
            return;
        }
        AutoShowManager.el.hidden = true;
        document.body.classList.remove('is-auto-show');
        if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
        }
    }

    static resize() {
        const canvas = AutoShowManager.canvas;
        const dpr = window.devicePixelRatio || 1;
        if (AutoShowManager.mode === 'inline') {
            const rect = DOM.svgContainer.getBoundingClientRect();
            canvas.width = Math.max(1, Math.round(rect.width * dpr));
            canvas.height = Math.max(1, Math.round(rect.height * dpr));
            const lineCssInline = SVGRenderer.resolveStrokeWidth(ParameterManager.parseValue(DOM.colors.lineWidth.value));
            AutoShowManager.lineScale = Math.max(0.15, lineCssInline) * dpr;
            return;
        }
        const width = Math.max(1, Math.round(window.innerWidth * dpr));
        const height = Math.max(1, Math.round(window.innerHeight * dpr));
        canvas.width = width;
        canvas.height = height;
        // 線の太さ：作図画面で見えている太さを、全画面の大きさに合わせて同じ割合にする
        const view = CanvasRenderer.getViewCanvas();
        const viewWidth = (view && view.getBoundingClientRect().width) || 600;
        const lineCss = SVGRenderer.resolveStrokeWidth(ParameterManager.parseValue(DOM.colors.lineWidth.value));
        AutoShowManager.lineScale = Math.max(0.15, lineCss * (Math.min(window.innerWidth, window.innerHeight) / viewWidth)) * dpr;
    }

    static setSpeed(key) {
        if (!AutoShowManager.speeds[key]) return;
        AutoShowManager.speedKey = key;
        AutoShowManager.allBars().flatMap((bar) => [...bar.querySelectorAll('[data-speed]')]).forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.speed === key));
        });
    }

    static togglePause() {
        AutoShowManager.paused = !AutoShowManager.paused;
        AutoShowManager.updatePauseButton();
    }

    static updatePauseButton() {
        AutoShowManager.allBars().forEach((bar) => {
            const button = bar.querySelector('[data-act="pause"]');
            if (!button) return;
            button.innerHTML = AutoShowManager.paused
                ? `<i class="fas fa-play"></i><span>${L('再開', 'Resume')}</span>`
                : `<i class="fas fa-pause"></i><span>${L('一時停止', 'Pause')}</span>`;
        });
    }

    static showBar() {
        const el = AutoShowManager.el;
        el.classList.add('is-bar-visible');
        clearTimeout(AutoShowManager.hideTimer);
        AutoShowManager.hideTimer = setTimeout(() => el.classList.remove('is-bar-visible'), 2500);
    }

    static startNextScene() {
        if (AutoShowManager.nextScene) {
            // 切り替えの途中なら、すぐに次へ
            AutoShowManager.scene = AutoShowManager.nextScene;
        }
        AutoShowManager.nextScene = AutoShowManager.makeScene(AutoShowManager.random, false);
        AutoShowManager.fade = 0;
        AutoShowManager.sceneClock = 0;
    }

    // 時間を dt 秒進めて1コマ描く
    static step(dt) {
        const canvas = AutoShowManager.canvas;
        const ctx = canvas.getContext('2d');
        const speed = AutoShowManager.speeds[AutoShowManager.speedKey];
        const advance = AutoShowManager.paused ? 0 : dt * speed;

        AutoShowManager.scene.time += advance;
        if (!AutoShowManager.paused) AutoShowManager.sceneClock += dt;
        if (!AutoShowManager.nextScene && AutoShowManager.sceneClock >= AutoShowManager.sceneSeconds) {
            AutoShowManager.startNextScene();
        }

        AutoShowManager.paintScene(ctx, canvas.width, canvas.height, AutoShowManager.scene);

        if (AutoShowManager.nextScene) {
            AutoShowManager.nextScene.time += advance;
            if (!AutoShowManager.paused) AutoShowManager.fade = Math.min(1, AutoShowManager.fade + dt / AutoShowManager.fadeSeconds);
            const buffer = AutoShowManager.buffer || (AutoShowManager.buffer = document.createElement('canvas'));
            if (buffer.width !== canvas.width) buffer.width = canvas.width;
            if (buffer.height !== canvas.height) buffer.height = canvas.height;
            AutoShowManager.paintScene(buffer.getContext('2d'), canvas.width, canvas.height, AutoShowManager.nextScene);
            // なめらかに溶けるよう、始めと終わりをゆっくりにする
            const t = AutoShowManager.fade;
            ctx.globalAlpha = t * t * (3 - 2 * t);
            ctx.drawImage(buffer, 0, 0);
            ctx.globalAlpha = 1;
            if (AutoShowManager.fade >= 1) {
                AutoShowManager.scene = AutoShowManager.nextScene;
                AutoShowManager.nextScene = null;
                AutoShowManager.sceneClock = 0;
            }
        }

        // 図の中で動かしているときは、右の数値と色も 1 秒に 10 回ほど書き換える
        if (AutoShowManager.mode === 'inline') {
            AutoShowManager.panelClock += dt;
            if (AutoShowManager.panelClock >= 0.1) {
                AutoShowManager.panelClock = 0;
                AutoShowManager.updatePanel();
            }
        }
    }

    static loop(now) {
        if (!AutoShowManager.running) return;
        const dt = Math.min(0.1, Math.max(0, (now - AutoShowManager.lastNow) / 1000));
        AutoShowManager.lastNow = now;
        AutoShowManager.step(dt);
        AutoShowManager.frameId = requestAnimationFrame((next) => AutoShowManager.loop(next));
    }
}

class DrawingController {
    static resizeCanvas() {
        const shorterSide = Math.min(window.innerWidth, window.innerHeight);
        const size = shorterSide * AppConfig.canvas.amplitudeRatio;
        DOM.canvas.width = size;
        DOM.canvas.height = size;
        DrawingController.updateAndDraw();
    }

    static updateAndDraw() {
        DOM.canvas.style.display = 'none';
        DOM.svgContainer.style.display = 'block';
        SVGRenderer.draw(ParameterManager.getCurrentParameters());
    }
}

class EventManager {
    static initialize() {
        EventManager.setupParameterEvents();
        EventManager.setupColorEvents();
        EventManager.setupControlEvents();
        EventManager.setupAnimationEvents();
        EventManager.setupZoomPanEvents();
        EventManager.setupDownloadEvents();
        EventManager.setupWindowEvents();
    }

    static setupParameterEvents() {
        DOM.controls.randomizeParams.addEventListener('click', () => {
            AnimationManager.stop();
            ParameterManager.setParameters(ParameterManager.generateRandomParameters());
            DrawingController.updateAndDraw();
        });

        DOM.controls.equalAB.addEventListener('click', () => {
            AnimationManager.stop();
            ParameterManager.setParameter('b', DOM.params.a.slider.value);
            DrawingController.updateAndDraw();
        });

        DOM.controls.oppositeAB.addEventListener('click', () => {
            AnimationManager.stop();
            ParameterManager.setParameter('b', -ParameterManager.parseValue(DOM.params.a.slider.value));
            DrawingController.updateAndDraw();
        });

        DOM.controls.saveParams.addEventListener('click', () => ParameterManager.saveParameters());
        DOM.controls.loadParams.addEventListener('click', () => ParameterManager.loadParameters());

        EventManager.setupArrowKeySteps();
    }

    // 数字の欄で ↑↓ を押すと、横のスライダーの1目盛りずつ値を変える（Shift で10目盛り）
    static setupArrowKeySteps() {
        document.querySelectorAll('.param-input').forEach((input) => {
            const slider = document.getElementById(input.id.replace(/Display$/, ''));
            if (!slider || slider === input) return;

            input.addEventListener('keydown', (event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                event.preventDefault();

                const stepText = slider.getAttribute('step') || '1';
                const step = parseFloat(stepText) || 1;
                const decimals = (stepText.split('.')[1] || '').length;
                const min = parseFloat(slider.min);
                const max = parseFloat(slider.max);
                let current = parseFloat(input.value);
                if (!Number.isFinite(current)) current = parseFloat(slider.value);

                const direction = event.key === 'ArrowUp' ? 1 : -1;
                let next = current + direction * step * (event.shiftKey ? 10 : 1);
                if (Number.isFinite(min)) next = Math.max(min, next);
                if (Number.isFinite(max)) next = Math.min(max, next);

                input.value = String(Number(next.toFixed(decimals)));
                // 手で打ったときと同じ処理（スライダーへの反映と再描画）を通す
                input.dispatchEvent(new Event('input', { bubbles: true }));
            });
        });
    }

    static setupColorEvents() {
        FillManager.setupButtons();
        DOM.controls.randomizeColors.addEventListener('click', () => {
            AnimationManager.stop();
            // 色だけを変える（線太さは利用者が選んだ値のまま。v1.5.0 から）
            ColorManager.applyColorScheme(ColorManager.generateRandomColorScheme());
            FillManager.randomizeColor();
            DrawingController.updateAndDraw();
        });

        // 白地に黒／黒地に白：背景（内側・外側）と、線・塗り色を1回で入れる。塗りの有無と濃さ、線太さは変えない
        document.querySelectorAll('.mono-button').forEach((button) => {
            button.addEventListener('click', () => {
                AnimationManager.stop();
                const isWhite = button.dataset.mono === 'white';
                const background = isWhite ? '#FFFFFF' : '#000000';
                const ink = isWhite ? '#000000' : '#FFFFFF';
                ColorManager.applyColorScheme({ inner: background, outer: background, line: ink });
                DOM.colors.fill.value = ink;
                DrawingController.updateAndDraw();
            });
        });
    }

    static setupAnimationEvents() {
        DOM.controls.animation.setStart.addEventListener('click', () => AnimationManager.setStart());
        DOM.controls.animation.setEnd.addEventListener('click', () => AnimationManager.setEnd());
        DOM.controls.animation.restoreStart.addEventListener('click', () => AnimationManager.restoreStart());
        DOM.controls.animation.restoreEnd.addEventListener('click', () => AnimationManager.restoreEnd());
        DOM.controls.animation.play.addEventListener('click', () => AnimationManager.play());
        DOM.controls.animation.stop.addEventListener('click', () => AnimationManager.stop());
        DOM.controls.animation.progress.addEventListener('input', (event) => AnimationManager.scrub(event.target.value));
        const autoShowButton = document.getElementById('auto-show-button');
        if (autoShowButton) {
            autoShowButton.addEventListener('click', () => {
                // 図の中で動いている間にもう一度押したら止める
                if (AutoShowManager.running && AutoShowManager.mode === 'inline') AutoShowManager.close();
                else AutoShowManager.open({ inline: true });
            });
        }
        const fullButton = document.getElementById('auto-show-full-button');
        if (fullButton) {
            fullButton.addEventListener('click', () => {
                // 図の中で動いていたら止め（始める前の模様に戻し）、その模様から全画面を始める
                if (AutoShowManager.running) AutoShowManager.close();
                AutoShowManager.open();
            });
        }
    }

    static setupControlEvents() {
        DOM.controls.printParameters.addEventListener('change', () => DrawingController.updateAndDraw());
        DOM.controls.tweet.addEventListener('click', () => ShareManager.toggle());
    }

    static setupZoomPanEvents() {
        DOM.zoom.in.addEventListener('click', () => {
            ZoomPanManager.setZoom(AppState.zoomScale * 1.25);
        });

        DOM.zoom.out.addEventListener('click', () => {
            ZoomPanManager.setZoom(AppState.zoomScale / 1.25);
        });

        DOM.zoom.reset.addEventListener('click', () => ZoomPanManager.reset());

        DOM.svgContainer.addEventListener('wheel', (event) => {
            event.preventDefault();
            const zoomFactor = 1 + AppConfig.zoom.zoomStep;
            const nextScale = event.deltaY < 0
                ? AppState.zoomScale * zoomFactor
                : AppState.zoomScale / zoomFactor;
            ZoomPanManager.setZoom(nextScale, event.clientX, event.clientY);
        }, { passive: false });

        DOM.svgContainer.addEventListener('mousedown', (event) => {
            event.preventDefault();
            AppState.isDragging = true;
            AppState.lastPointer = { x: event.clientX, y: event.clientY };
            DOM.svgContainer.style.cursor = 'grabbing';
        });

        document.addEventListener('mousemove', (event) => {
            if (!AppState.isDragging || !AppState.lastPointer) return;

            ZoomPanManager.pan(
                event.clientX - AppState.lastPointer.x,
                event.clientY - AppState.lastPointer.y
            );
            AppState.lastPointer = { x: event.clientX, y: event.clientY };
        });

        document.addEventListener('mouseup', () => {
            AppState.isDragging = false;
            AppState.lastPointer = null;
            DOM.svgContainer.style.cursor = 'grab';
        });

        EventManager.setupTouchZoomPanEvents();
    }

    static setupTouchZoomPanEvents() {
        let initialDistance = 0;
        let initialScale = 1;

        DOM.svgContainer.addEventListener('touchstart', (event) => {
            event.preventDefault();

            if (event.touches.length === 1) {
                const touch = event.touches[0];
                AppState.isDragging = true;
                AppState.lastPointer = { x: touch.clientX, y: touch.clientY };
            } else if (event.touches.length === 2) {
                AppState.isDragging = false;
                initialDistance = ZoomPanManager.getTouchDistance(event.touches[0], event.touches[1]);
                initialScale = AppState.zoomScale;
            }
        }, { passive: false });

        DOM.svgContainer.addEventListener('touchmove', (event) => {
            event.preventDefault();

            if (event.touches.length === 1 && AppState.isDragging && AppState.lastPointer) {
                const touch = event.touches[0];
                ZoomPanManager.pan(touch.clientX - AppState.lastPointer.x, touch.clientY - AppState.lastPointer.y);
                AppState.lastPointer = { x: touch.clientX, y: touch.clientY };
            } else if (event.touches.length === 2 && initialDistance > 0) {
                const currentDistance = ZoomPanManager.getTouchDistance(event.touches[0], event.touches[1]);
                const centerX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
                const centerY = (event.touches[0].clientY + event.touches[1].clientY) / 2;
                ZoomPanManager.setZoom(initialScale * (currentDistance / initialDistance), centerX, centerY);
            }
        }, { passive: false });

        DOM.svgContainer.addEventListener('touchend', (event) => {
            event.preventDefault();

            const now = Date.now();
            if (now - AppState.lastTapTime < AppConfig.zoom.doubleTapMs) {
                ZoomPanManager.reset();
            }
            AppState.lastTapTime = now;

            if (event.touches.length === 0) {
                AppState.isDragging = false;
                AppState.lastPointer = null;
                initialDistance = 0;
            } else if (event.touches.length === 1) {
                const touch = event.touches[0];
                AppState.isDragging = true;
                AppState.lastPointer = { x: touch.clientX, y: touch.clientY };
                initialDistance = 0;
            }
        }, { passive: false });
    }

    static setupDownloadEvents() {
        Object.entries(DOM.controls.downloads).forEach(([format, link]) => {
            link.addEventListener('click', async (event) => {
                event.preventDefault();
                await FileExportManager.prepareDownload(format);
                FileExportManager.triggerDownload(link);
            });
        });

        const videoButton = document.getElementById('downloadVideo');
        if (videoButton) videoButton.addEventListener('click', () => VideoExportManager.export());
    }

    static setupWindowEvents() {
        // 言語の切り替え（日本語｜English）では、今の模様（?R=… の数値と色）を持ったまま移る
        document.querySelectorAll('.lang-switch a[data-keep-query]').forEach((link) => {
            link.addEventListener('click', () => {
                const target = new URL(link.getAttribute('href'), window.location.href);
                target.search = new URL(UrlStateManager.buildUrl()).search;
                link.href = target.toString();
            });
        });
        window.addEventListener('load', () => DrawingController.resizeCanvas());
        window.addEventListener('resize', () => DrawingController.resizeCanvas());
    }
}

class App {
    static initialize() {
        DOM.init();
        EventManager.initialize();
        UrlStateManager.readFromUrl();

        window.syncValue = ParameterManager.syncValue;
        window.updateAndDraw = DrawingController.updateAndDraw;

        DrawingController.resizeCanvas();
        console.log(`${AppConfig.appName} v${AppConfig.version} initialized`);
    }
}

document.addEventListener('DOMContentLoaded', () => App.initialize());
