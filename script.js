const AppConfig = {
    appName: '曼荼羅エクストリーム',
    version: '1.5.0',
    shareUrl: 'https://mandala.softex-celware.com/',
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
            lineWidthDisplay: document.getElementById('lineWidthDisplay')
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
                lineWidth: ParameterManager.parseValue(DOM.colors.lineWidth.value)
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
        url.searchParams.set('print', DOM.controls.printParameters.checked ? '1' : '0');

        return url.toString();
    }

    static updateBrowserUrl() {
        const url = UrlStateManager.buildUrl();
        window.history.replaceState(null, '', url);
    }

    static buildShareUrl() {
        return UrlStateManager.buildUrl(AppConfig.shareUrl);
    }

    static formatNumber(value) {
        return Number(value).toFixed(4).replace(/\.?0+$/, '');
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
        SVGRenderer.drawCurve(svg, points, dimensions);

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
            printText
        };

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
        svg.setAttribute('aria-label', 'リサージュとトロコイド曲線の描画');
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
            canvas.setAttribute('aria-label', 'リサージュとトロコイド曲線の描画');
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
    static renderToCanvas(width, height) {
        const drawing = AppState.drawing;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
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

        CanvasRenderer.strokeSegments(ctx, drawing.points, drawing.colors.line, linePixelWidth / k);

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
        AnimationManager.restoreState(AnimationManager.startState, 0, '開始状態に戻しました');
    }

    static restoreEnd() {
        AnimationManager.restoreState(AnimationManager.endState, 1, '終了状態に戻しました');
    }

    static restoreState(state, progress, message) {
        if (!state) {
            AnimationManager.updateStatus('状態が未設定です');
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
            AnimationManager.updateStatus('開始と終了を設定してください');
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

        AnimationManager.applyProgress(progress, `再生中 ${Math.round(progress * 100)}%`);

        if (progress < 1) {
            AnimationManager.frameId = requestAnimationFrame((timestamp) => AnimationManager.tick(timestamp));
            return;
        }

        AnimationManager.frameId = null;
        AnimationManager.progress = 1;
        ParameterManager.setDrawingState(AnimationManager.endState);
        SVGRenderer.draw(ParameterManager.getCurrentParameters(), { preserveView: true });
        UrlStateManager.updateBrowserUrl();
        AnimationManager.updateProgressControl();
        AnimationManager.updateStatus('完了');
    }

    static scrub(value) {
        if (!AnimationManager.startState || !AnimationManager.endState) {
            AnimationManager.updateStatus('開始と終了を設定してください');
            AnimationManager.updateProgressControl();
            return;
        }

        AnimationManager.stop(false);
        const progress = Math.max(0, Math.min(1, Number(value) / 100));
        AnimationManager.applyProgress(progress, `位置 ${Math.round(progress * 100)}%`);
        UrlStateManager.updateBrowserUrl();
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
                lineWidth: AnimationManager.lerp(start.colors.lineWidth, end.colors.lineWidth, progress)
            }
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
        const startText = AnimationManager.startState ? '設定済み' : '未設定';
        const endText = AnimationManager.endState ? '設定済み' : '未設定';
        DOM.controls.animation.status.textContent = `開始: ${startText} / 終了: ${endText}${extraText ? ` / ${extraText}` : ''}`;
    }

    static updateProgressControl() {
        DOM.controls.animation.progress.value = Math.round(AnimationManager.progress * 100);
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
        UrlStateManager.updateBrowserUrl();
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
    }

    static setupColorEvents() {
        DOM.controls.randomizeColors.addEventListener('click', () => {
            AnimationManager.stop();
            // 色だけを変える（線太さは利用者が選んだ値のまま。v1.5.0 から）
            ColorManager.applyColorScheme(ColorManager.generateRandomColorScheme());
            DrawingController.updateAndDraw();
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
    }

    static setupControlEvents() {
        DOM.controls.printParameters.addEventListener('change', () => DrawingController.updateAndDraw());
        DOM.controls.tweet.addEventListener('click', () => {
            const text = encodeURIComponent(`${AppConfig.appName}でリサージュ x トロコイド曲線を描きました。\n#曼荼羅エクストリーム`);
            const url = encodeURIComponent(UrlStateManager.buildShareUrl());
            window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'noopener,noreferrer');
        });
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
    }

    static setupWindowEvents() {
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
