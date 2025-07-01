/**
 * 曼荼羅エクストリーム(仮名) - リサージュ×トロコイド曲線描画ツール
 * バージョン: 1.07
 */

// ===================================
// 1. グローバル変数と設定
// ===================================

/**
 * アプリケーションの設定とグローバル変数
 */
const AppConfig = {
    // Canvas設定
    canvas: {
        amplitudeRatio: 0.8,     // キャンバスサイズに対する振幅の比率
        margin: 0.05,            // 描画時の余白（5%）
        defaultScale: 1,         // デフォルトのスケール
        exportWidth: 2000,       // エクスポート時の画像幅
        exportHeight: 2000       // エクスポート時の画像高さ
    },
    // デフォルトパラメータ
    defaultParams: {
        R: 9,           // 外円半径
        r: 4,           // 内円半径
        D: 0.71,        // 距離パラメータ
        N: 21,          // 周期パラメータ
        a: 6.911,       // X軸係数
        b: -6.911,      // Y軸係数
        M: 344          // 分割数
    },
    // UI設定
    ui: {
        retryDelay: 100,        // SVG生成失敗時の再試行遅延（ms）
        fontSizeRatio: 0.02     // テキストのフォントサイズ比率
    },
    // ズーム・パン設定
    zoom: {
        minScale: 0.1,          // 最小倍率（10%）
        maxScale: 10,           // 最大倍率（1000%）
        zoomStep: 0.1,          // ズームステップ
        wheelSensitivity: 0.001 // ホイール感度
    }
};

/**
 * DOM要素への参照を管理するオブジェクト
 */
const DOMElements = {
    // キャンバス関連
    canvas: null,
    ctx: null,
    svgContainer: null,
    
    // パラメータ入力要素
    params: {},
    
    // 色設定要素
    colors: {},
    
    // 制御要素
    controls: {},
    
    // 初期化
    init() {
        // キャンバス要素
        this.canvas = document.getElementById('lissajousCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.svgContainer = document.getElementById('svgContainer');
        
        // パラメータ入力要素
        this.params = {
            R: {
                input: document.getElementById('RValue'),
                display: document.getElementById('RValueDisplay')
            },
            r: {
                input: document.getElementById('rValue'),
                display: document.getElementById('rValueDisplay')
            },
            D: {
                input: document.getElementById('DValue'),
                display: document.getElementById('DValueDisplay')
            },
            N: {
                input: document.getElementById('NValue'),
                display: document.getElementById('NValueDisplay')
            },
            a: {
                input: document.getElementById('aValue'),
                display: document.getElementById('aValueDisplay')
            },
            b: {
                input: document.getElementById('bValue'),
                display: document.getElementById('bValueDisplay')
            },
            M: {
                input: document.getElementById('MValue'),
                display: document.getElementById('MValueDisplay')
            }
        };
        
        // 色設定要素
        this.colors = {
            inner: document.getElementById('innerColor'),
            outer: document.getElementById('outerColor'),
            line: document.getElementById('lineColor'),
            lineWidth: document.getElementById('lineWidth')
        };
        
        // 制御要素
        this.controls = {
            printCheckbox: document.getElementById('print-checkbox'),
            randomizeParams: document.getElementById('randomize-parameter'),
            aEqualB: document.getElementById('a-equal-b'),
            aEqualMinusB: document.getElementById('a-equal--b'),
            saveParams: document.getElementById('save-parameter'),
            loadParams: document.getElementById('load-parameter'),
            randomizeColors: document.getElementById('randomizeColors'),
            tweetButton: document.getElementById('tweetButton'),
            downloadSVG: document.getElementById('downloadLinkSVG'),
            downloadJPG: document.getElementById('downloadLinkJPG'),
            downloadPNG: document.getElementById('downloadLinkPNG')
        };
        
        // ズーム制御要素
        this.zoom = {
            zoomIn: document.getElementById('zoomIn'),
            zoomOut: document.getElementById('zoomOut'),
            zoomReset: document.getElementById('zoomReset'),
            zoomLevel: document.getElementById('zoomLevel')
        };
    }
};

/**
 * 描画状態を管理するオブジェクト
 */
const DrawingState = {
    // ズーム・パン状態
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    
    // インタラクション状態
    isDragging: false,
    lastPosition: null,
    
    // タッチ操作状態
    isTouch: false,
    lastTouchDistance: 0,
    
    // SVG viewBox情報
    originalViewBox: null,
    currentViewBox: { x: 0, y: 0, width: 800, height: 800 }
};

// ===================================
// 2. 数学的計算関数
// ===================================

/**
 * 数学的計算を行うユーティリティクラス
 */
class MathUtils {
    /**
     * 最大公約数を計算
     * @param {number} a 
     * @param {number} b 
     * @returns {number}
     */
    static gcd(a, b) {
        if (!b) return a;
        return MathUtils.gcd(b, a % b);
    }
    
    /**
     * 最小公倍数を計算
     * @param {number} a 
     * @param {number} b 
     * @returns {number}
     */
    static lcm(a, b) {
        return Math.abs(a * b) / MathUtils.gcd(a, b);
    }
    
    /**
     * リサージュ×トロコイド曲線の座標を計算
     * @param {number} Rout 外円半径
     * @param {number} Rin 内円半径
     * @param {number} dbyr 距離比率
     * @param {number} N 周期パラメータ
     * @param {number} a X軸係数
     * @param {number} b Y軸係数
     * @param {number} M 分割数
     * @param {number} pointCount 描画点数
     * @returns {Array} 座標点の配列
     */
    static calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, b, M = 100) {
        const Pi = Math.PI;
        
        // 中心座標（固定値）
        const centerX = 300;
        const centerY = 350;
        
        // 計算パラメータ
        const Rd = Rin / dbyr;
        const dTheta = 2 * Pi / M * N;
        
        // 整数の場合は最小公倍数を使用して正確な周期を計算
        let pointCount = M * 10; // デフォルトの点数
        if (Number.isInteger(Rout) && Number.isInteger(Rin)) {
            const LCM_R = MathUtils.lcm(Rout, Rin);
            const rotationCount = LCM_R / Rout;
            pointCount = M * rotationCount;
        }
        
        // 座標点を計算
        const points = [];
        for (let i = 0; i <= pointCount + 1; i++) {
            const theta = dTheta * i;
            
            const x = centerX + (Rout - Rin) * Math.cos(a * theta) + 
                     Rd * Math.cos((Rout - Rin) / Rin * theta);
            const y = centerY + (Rout - Rin) * Math.sin(b * theta) - 
                     Rd * Math.sin((Rout - Rin) / Rin * theta);
            
            points.push({ x, y });
        }
        
        return points;
    }
}

// ===================================
// 3. ズーム・パン管理クラス
// ===================================

/**
 * ズーム・パン機能を管理するクラス
 */
class ZoomPanManager {
    /**
     * ズームレベルを設定
     * @param {number} newScale 新しいスケール値
     * @param {number} centerX ズーム中心X座標
     * @param {number} centerY ズーム中心Y座標
     */
    static setZoom(newScale, centerX = null, centerY = null) {
        // スケール制限
        newScale = Math.max(AppConfig.zoom.minScale, Math.min(AppConfig.zoom.maxScale, newScale));
        
        const svg = document.getElementById('lissajous-svg');
        if (!svg) return;
        
        const oldScale = DrawingState.scale;
        DrawingState.scale = newScale;
        
        // 中心点が指定されている場合、その点を中心にズーム
        if (centerX !== null && centerY !== null) {
            const rect = svg.getBoundingClientRect();
            const svgX = (centerX - rect.left) / rect.width * DrawingState.currentViewBox.width;
            const svgY = (centerY - rect.top) / rect.height * DrawingState.currentViewBox.height;
            
            // ズーム中心を維持するようにオフセットを調整
            const scaleRatio = newScale / oldScale;
            DrawingState.offsetX += (svgX - DrawingState.offsetX) * (1 - 1/scaleRatio);
            DrawingState.offsetY += (svgY - DrawingState.offsetY) * (1 - 1/scaleRatio);
        }
        
        ZoomPanManager.updateSVGTransform();
        ZoomPanManager.updateZoomDisplay();
    }
    
    /**
     * パン（移動）を実行
     * @param {number} deltaX X方向の移動量
     * @param {number} deltaY Y方向の移動量
     */
    static pan(deltaX, deltaY) {
        const svg = document.getElementById('lissajous-svg');
        if (!svg) return;
        
        const rect = svg.getBoundingClientRect();
        const scaleX = DrawingState.currentViewBox.width / rect.width;
        const scaleY = DrawingState.currentViewBox.height / rect.height;
        
        DrawingState.offsetX -= deltaX * scaleX / DrawingState.scale;
        DrawingState.offsetY -= deltaY * scaleY / DrawingState.scale;
        
        ZoomPanManager.updateSVGTransform();
    }
    
    /**
     * ズーム・パンをリセット
     */
    static reset() {
        DrawingState.scale = 1;
        DrawingState.offsetX = 0;
        DrawingState.offsetY = 0;
        
        ZoomPanManager.updateSVGTransform();
        ZoomPanManager.updateZoomDisplay();
    }
    
    /**
     * SVGのtransform属性を更新
     */
    static updateSVGTransform() {
        const svg = document.getElementById('lissajous-svg');
        if (!svg) return;
        
        const viewBox = DrawingState.currentViewBox;
        const newWidth = viewBox.width / DrawingState.scale;
        const newHeight = viewBox.height / DrawingState.scale;
        const newX = DrawingState.offsetX;
        const newY = DrawingState.offsetY;
        
        svg.setAttribute('viewBox', `${newX} ${newY} ${newWidth} ${newHeight}`);
    }
    
    /**
     * ズームレベル表示を更新
     */
    static updateZoomDisplay() {
        const zoomLevel = DOMElements.zoom.zoomLevel;
        if (zoomLevel) {
            const percentage = Math.round(DrawingState.scale * 100);
            zoomLevel.textContent = `${percentage}%`;
        }
    }
    
    /**
     * 2点間の距離を計算（タッチ用）
     * @param {Touch} touch1 タッチ1
     * @param {Touch} touch2 タッチ2
     * @returns {number} 距離
     */
    static getTouchDistance(touch1, touch2) {
        const dx = touch1.clientX - touch2.clientX;
        const dy = touch1.clientY - touch2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * SVGの初期ViewBoxを設定
     * @param {SVGElement} svg SVG要素
     */
    static initializeViewBox(svg) {
        const viewBox = svg.getAttribute('viewBox');
        if (viewBox) {
            const [x, y, width, height] = viewBox.split(' ').map(Number);
            DrawingState.originalViewBox = { x, y, width, height };
            DrawingState.currentViewBox = { x, y, width, height };
        }
    }
}

// ===================================
// 4. 色管理クラス
// ===================================

/**
 * 色の生成と管理を行うクラス
 */
class ColorManager {
    /**
     * 薄い色（背景用）をランダム生成
     * @returns {string} HEX色コード
     */
    static generateRandomLightColor() {
        let color = '#';
        for (let i = 0; i < 3; i++) {
            const value = Math.floor(Math.random() * (255 - 155 + 1)) + 155;
            const component = value.toString(16).toUpperCase().padStart(2, '0');
            color += component;
        }
        return color;
    }
    
    /**
     * 濃い色（線用）をランダム生成
     * @returns {string} HEX色コード
     */
    static generateRandomDarkColor() {
        let color = '#';
        for (let i = 0; i < 3; i++) {
            const value = Math.floor(Math.random() * 100);
            const component = value.toString(16).toUpperCase().padStart(2, '0');
            color += component;
        }
        return color;
    }
    
    /**
     * ランダムな色の組み合わせを生成
     * @returns {Object} 色の組み合わせオブジェクト
     */
    static generateRandomColorScheme() {
        if (Math.random() < 0.5) {
            // 明るい背景パターン
            return {
                inner: ColorManager.generateRandomLightColor(),
                outer: ColorManager.generateRandomLightColor(),
                line: ColorManager.generateRandomDarkColor()
            };
        } else {
            // 暗い背景パターン
            return {
                inner: ColorManager.generateRandomDarkColor(),
                outer: ColorManager.generateRandomDarkColor(),
                line: ColorManager.generateRandomLightColor()
            };
        }
    }
}

// ===================================
// 4. 描画エンジンクラス
// ===================================

/**
 * SVG描画を管理するクラス
 */
class SVGRenderer {
    /**
     * SVGでリサージュトロコイド曲線を描画
     * @param {number} Rout 外円半径
     * @param {number} Rin 内円半径
     * @param {number} dbyr 距離比率
     * @param {number} N 周期パラメータ
     * @param {number} a X軸係数
     * @param {number} b Y軸係数
     * @param {number} M 分割数
     * @param {number} pointCount 描画点数
     */
    static drawLissajousTrochoid(Rout, Rin, dbyr, N, a, b, M = 100) {
        const svgContainer = DOMElements.svgContainer;
        
        // 既存のSVG要素を削除
        while (svgContainer.firstChild) {
            svgContainer.removeChild(svgContainer.firstChild);
        }
        
        // 色と線幅の取得
        const colors = {
            inner: DOMElements.colors.inner.value,
            outer: DOMElements.colors.outer.value,
            line: DOMElements.colors.line.value
        };
        const lineWidth = parseFloat(DOMElements.colors.lineWidth.value);
        
        // 座標点を計算
        const points = MathUtils.calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, b, M);
        
        // 描画範囲を計算
        const bounds = SVGRenderer.calculateBounds(points);
        const svgDimensions = SVGRenderer.calculateSVGDimensions(bounds);
        
        // SVG要素を作成
        const svg = SVGRenderer.createSVGElement(svgDimensions);
        
        // 背景を描画
        SVGRenderer.drawBackground(svg, svgDimensions, colors);
        
        // 曲線を描画
        SVGRenderer.drawCurve(svg, points, svgDimensions, bounds, colors.line, lineWidth);
        
        // テキストを描画（チェックボックスがオンの場合）
        if (DOMElements.controls.printCheckbox.checked) {
            SVGRenderer.drawParameterText(svg, svgDimensions, Rout, Rin, dbyr, N, a, b, M);
        }
        
        // SVGをDOMに追加
        SVGRenderer.addToDOM(svg, svgContainer);
    }
    
    /**
     * 描画範囲を計算
     * @param {Array} points 座標点の配列
     * @returns {Object} 境界情報
     */
    static calculateBounds(points) {
        let maxX = -Infinity, minX = Infinity;
        let maxY = -Infinity, minY = Infinity;
        
        for (const point of points) {
            maxX = Math.max(maxX, point.x);
            minX = Math.min(minX, point.x);
            maxY = Math.max(maxY, point.y);
            minY = Math.min(minY, point.y);
        }
        
        return { maxX, minX, maxY, minY };
    }
    
    /**
     * SVGの寸法を計算
     * @param {Object} bounds 境界情報
     * @returns {Object} SVG寸法情報
     */
    static calculateSVGDimensions(bounds) {
        const canvas = DOMElements.canvas;
        const margin = AppConfig.canvas.margin;
        
        const svgWidth = canvas.width;
        const svgHeight = canvas.height;
        const scaleX = (svgWidth * (1 - 2 * margin)) / (bounds.maxX - bounds.minX);
        const scaleY = (svgHeight * (1 - 2 * margin)) / (bounds.maxY - bounds.minY);
        const finalScale = Math.min(scaleX, scaleY);
        const adjustedOffsetX = svgWidth * margin - bounds.minX * finalScale;
        const adjustedOffsetY = svgHeight * margin - bounds.minY * finalScale;
        
        return {
            width: svgWidth,
            height: svgHeight,
            scale: finalScale,
            offsetX: adjustedOffsetX,
            offsetY: adjustedOffsetY
        };
    }
    
    /**
     * SVG要素を作成
     * @param {Object} dimensions 寸法情報
     * @returns {SVGElement} SVG要素
     */
    static createSVGElement(dimensions) {
        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttributeNS(null, 'width', dimensions.width);
        svg.setAttributeNS(null, 'height', dimensions.height);
        svg.setAttribute('id', 'lissajous-svg');
        return svg;
    }
    
    /**
     * 背景を描画
     * @param {SVGElement} svg SVG要素
     * @param {Object} dimensions 寸法情報
     * @param {Object} colors 色情報
     */
    static drawBackground(svg, dimensions, colors) {
        const svgNS = "http://www.w3.org/2000/svg";
        
        // グラデーション定義
        const defs = document.createElementNS(svgNS, "defs");
        const radialGradient = document.createElementNS(svgNS, "radialGradient");
        radialGradient.setAttributeNS(null, 'id', 'backgroundRadialGradient');
        radialGradient.setAttributeNS(null, 'cx', '50%');
        radialGradient.setAttributeNS(null, 'cy', '50%');
        radialGradient.setAttributeNS(null, 'r', '50%');
        
        const stop1 = document.createElementNS(svgNS, "stop");
        stop1.setAttributeNS(null, 'offset', '0%');
        stop1.setAttributeNS(null, 'stop-color', colors.inner);
        
        const stop2 = document.createElementNS(svgNS, "stop");
        stop2.setAttributeNS(null, 'offset', '100%');
        stop2.setAttributeNS(null, 'stop-color', colors.outer);
        
        radialGradient.appendChild(stop1);
        radialGradient.appendChild(stop2);
        defs.appendChild(radialGradient);
        svg.appendChild(defs);
        
        // 背景矩形
        const backgroundRect = document.createElementNS(svgNS, 'rect');
        backgroundRect.setAttributeNS(null, 'width', dimensions.width);
        backgroundRect.setAttributeNS(null, 'height', dimensions.height);
        backgroundRect.setAttributeNS(null, 'fill', 'url(#backgroundRadialGradient)');
        svg.appendChild(backgroundRect);
        
        // 外枠
        const outerRect = document.createElementNS(svgNS, 'rect');
        outerRect.setAttributeNS(null, 'width', dimensions.width);
        outerRect.setAttributeNS(null, 'height', dimensions.height);
        outerRect.setAttributeNS(null, 'fill', 'none');
        outerRect.setAttributeNS(null, 'stroke', 'black');
        outerRect.setAttributeNS(null, 'stroke-width', '2');
        svg.appendChild(outerRect);
    }
    
    /**
     * 曲線を描画
     * @param {SVGElement} svg SVG要素
     * @param {Array} points 座標点の配列
     * @param {Object} dimensions 寸法情報
     * @param {Object} bounds 境界情報
     * @param {string} lineColor 線の色
     * @param {number} lineWidth 線の太さ
     */
    static drawCurve(svg, points, dimensions, bounds, lineColor, lineWidth) {
        const svgNS = "http://www.w3.org/2000/svg";
        
        // パスデータを作成
        let pathData = '';
        for (const point of points) {
            const adjustedX = point.x * dimensions.scale + dimensions.offsetX;
            const adjustedY = point.y * dimensions.scale + dimensions.offsetY;
            pathData += `${adjustedX},${adjustedY} `;
        }
        
        // パス要素を作成
        const path = document.createElementNS(svgNS, 'polyline');
        path.setAttributeNS(null, 'points', pathData);
        path.setAttributeNS(null, 'fill', 'none');
        path.setAttributeNS(null, 'stroke', lineColor);
        path.setAttributeNS(null, 'stroke-width', lineWidth);
        
        svg.appendChild(path);
    }
    
    /**
     * パラメータテキストを描画
     * @param {SVGElement} svg SVG要素
     * @param {Object} dimensions 寸法情報
     * @param {number} Rout 外円半径
     * @param {number} Rin 内円半径
     * @param {number} dbyr 距離比率
     * @param {number} N 周期パラメータ
     * @param {number} a X軸係数
     * @param {number} b Y軸係数
     * @param {number} M 分割数
     */
    static drawParameterText(svg, dimensions, Rout, Rin, dbyr, N, a, b, M) {
        const svgNS = "http://www.w3.org/2000/svg";
        
        const fontSize = dimensions.height * AppConfig.ui.fontSizeRatio;
        const text = `R: ${Rout}, r: ${Rin}, D: ${dbyr}, N: ${N}, a: ${a}, b: ${b}, M: ${M}, X:@aero_iki`;
        
        const textElement = document.createElementNS(svgNS, 'text');
        textElement.setAttributeNS(null, 'x', dimensions.width - 10);
        textElement.setAttributeNS(null, 'y', dimensions.height - 10);
        textElement.setAttributeNS(null, 'font-size', fontSize);
        textElement.setAttributeNS(null, 'text-anchor', 'end');
        textElement.textContent = text;
        
        svg.appendChild(textElement);
    }
    
    /**
     * SVGをDOMに追加
     * @param {SVGElement} svg SVG要素
     * @param {HTMLElement} container コンテナ要素
     */
    static addToDOM(svg, container) {
        // 既存のSVG要素を削除
        const existingSVG = document.getElementById('lissajous-svg');
        if (existingSVG) {
            document.body.removeChild(existingSVG);
        }
        
        // 新しいSVG要素を追加
        document.body.appendChild(svg);
        container.innerHTML = '';
        container.appendChild(svg);
        
        // ズーム機能を初期化
        ZoomPanManager.initializeViewBox(svg);
        ZoomPanManager.reset();
    }
}

// ===================================
// 5. ファイル出力管理クラス
// ===================================

/**
 * ファイルのダウンロード機能を管理するクラス
 */
class FileExportManager {
    /**
     * ファイル名を生成
     * @returns {string} パラメータ情報を含むファイル名
     */
    static generateFilename() {
        const params = ParameterManager.getCurrentParameters();
        return `R${params.R}_r${params.r}_D${params.D}_N${params.N}_a${params.a}_b${params.b}_M${params.M}`;
    }
    
    /**
     * ダウンロードリンクを更新
     * @param {string} format ファイル形式（svg/jpg/png）
     * @param {number} quality 画質（0の場合はデフォルト）
     * @returns {Promise} 処理完了のPromise
     */
    static async updateDownloadLink(format, quality = 0) {
        return new Promise((resolve) => {
            const svg = document.getElementById('lissajous-svg');
            const downloadLink = document.getElementById(`downloadLink${format.toUpperCase()}`);
            
            // SVG要素が存在しない場合は描画を実行
            if (!svg) {
                console.log('SVG要素が存在しません。描画を実行中...');
                DrawingController.updateAndDraw();
                setTimeout(() => {
                    FileExportManager.updateDownloadLink(format, quality).then(resolve);
                }, AppConfig.ui.retryDelay);
                return;
            }
            
            if (format === 'svg') {
                FileExportManager.exportSVG(svg, downloadLink, resolve);
            } else {
                FileExportManager.exportRasterImage(svg, downloadLink, format, quality, resolve);
            }
        });
    }
    
    /**
     * SVGファイルとしてエクスポート
     * @param {SVGElement} svg SVG要素
     * @param {HTMLElement} downloadLink ダウンロードリンク要素
     * @param {Function} resolve Promise resolve関数
     */
    static exportSVG(svg, downloadLink, resolve) {
        const serializer = new XMLSerializer();
        const svgString = serializer.serializeToString(svg);
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const filename = FileExportManager.generateFilename();
        
        downloadLink.href = url;
        downloadLink.download = filename + '.svg';
        resolve();
    }
    
    /**
     * ラスター画像としてエクスポート
     * @param {SVGElement} svg SVG要素
     * @param {HTMLElement} downloadLink ダウンロードリンク要素
     * @param {string} format ファイル形式
     * @param {number} quality 画質
     * @param {Function} resolve Promise resolve関数
     */
    static exportRasterImage(svg, downloadLink, format, quality, resolve) {
        const canvas = document.createElement("canvas");
        const img = new Image();
        const svgData = new XMLSerializer().serializeToString(svg);
        const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
        const svgUrl = URL.createObjectURL(svgBlob);
        
        img.onload = function () {
            // キャンバスサイズを設定
            if (quality !== 0) {
                canvas.width = quality;
                canvas.height = quality;
            } else {
                canvas.width = AppConfig.canvas.exportWidth;
                canvas.height = AppConfig.canvas.exportHeight;
            }
            
            // 画像を描画
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataURL = canvas.toDataURL(`image/${format}`, 1.0);
            
            // ダウンロードリンクを設定
            const filename = FileExportManager.generateFilename();
            downloadLink.href = dataURL;
            downloadLink.download = filename + `.${format}`;
            
            URL.revokeObjectURL(svgUrl);
            resolve();
        };
        
        img.onerror = function() {
            console.error('画像の読み込みに失敗しました');
            resolve();
        };
        
        img.src = svgUrl;
    }
}

// ===================================
// 6. パラメータ管理クラス
// ===================================

/**
 * パラメータの管理と同期を行うクラス
 */
class ParameterManager {
    /**
     * 現在のパラメータを取得
     * @returns {Object} パラメータオブジェクト
     */
    static getCurrentParameters() {
        return {
            R: parseFloat(DOMElements.params.R.input.value),
            r: parseFloat(DOMElements.params.r.input.value),
            D: parseFloat(DOMElements.params.D.input.value),
            N: parseInt(DOMElements.params.N.input.value, 10),
            a: parseFloat(DOMElements.params.a.input.value),
            b: parseFloat(DOMElements.params.b.input.value),
            M: parseInt(DOMElements.params.M.input.value, 10)
        };
    }
    
    /**
     * パラメータを設定
     * @param {Object} params パラメータオブジェクト
     */
    static setParameters(params) {
        for (const [key, value] of Object.entries(params)) {
            if (DOMElements.params[key]) {
                DOMElements.params[key].input.value = value;
                DOMElements.params[key].display.value = value;
            }
        }
    }
    
    /**
     * 値を同期（入力フィールドとスライダー間）
     * @param {string} targetId 同期先の要素ID
     * @param {string} value 設定する値
     */
    static syncValue(targetId, value) {
        const element = document.getElementById(targetId);
        if (element) {
            element.value = value;
        }
    }
    
    /**
     * 値を同期して更新イベントを発火
     * @param {string} textId テキスト入力のID
     * @param {string} sliderId スライダーのID
     * @param {string} value 設定する値
     */
    static syncAndTrigger(textId, sliderId, value) {
        const textElement = document.getElementById(textId);
        const sliderElement = document.getElementById(sliderId);
        
        if (textElement && sliderElement) {
            textElement.value = value;
            sliderElement.value = value;
            
            textElement.dispatchEvent(new Event('input'));
            sliderElement.dispatchEvent(new Event('input'));
        }
    }
    
    /**
     * ランダムなパラメータを生成
     * @returns {Object} ランダムパラメータオブジェクト
     */
    static generateRandomParameters() {
        const R = Math.floor(Math.random() * 100) + 1;
        const r = Math.floor(Math.random() * 100) + 1;
        const D = Math.random() * 20 + 0.01;
        const N = Math.floor(Math.random() * 100) + 1;
        const a = Math.random() * 20 - 10;
        const x = (Math.floor(Math.random() * 5) + 1) * (Math.floor(Math.random() * 5) + 1) + 1;
        let b = a / x;
        if (x === 1 && Math.random() < 0.5) {
            b = b + 0.001;
        }
        const M = Math.floor(Math.random() * 901) + 100;
        
        return { R, r, D, N, a, b, M };
    }
    
    /**
     * パラメータを一時保存
     */
    static saveParameters() {
        const parameters = ParameterManager.getCurrentParameters();
        localStorage.setItem("savedParameters", JSON.stringify(parameters));
    }
    
    /**
     * 保存されたパラメータを読み込み
     */
    static loadParameters() {
        const savedParameters = JSON.parse(localStorage.getItem("savedParameters"));
        
        if (!savedParameters) {
            return;
        }
        
        // パラメータを設定（PointCountは除外）
        for (const [key, value] of Object.entries(savedParameters)) {
            if (key === 'PointCount' || key === 'pointCount') {
                continue; // 点数パラメータはスキップ
            }
            if (DOMElements.params[key]) {
                const displayId = DOMElements.params[key].display.id;
                const inputId = DOMElements.params[key].input.id;
                ParameterManager.syncAndTrigger(displayId, inputId, value);
            }
        }
        
        DrawingController.updateAndDraw();
    }
}

// ===================================
// 7. 描画制御クラス
// ===================================

/**
 * 描画の制御を行うメインクラス
 */
class DrawingController {
    /**
     * キャンバスサイズを更新
     */
    static resizeCanvas() {
        const canvas = DOMElements.canvas;
        
        if (window.innerWidth > window.innerHeight) {
            // 横長デバイス
            canvas.width = window.innerHeight * AppConfig.canvas.amplitudeRatio;
            canvas.height = window.innerHeight * AppConfig.canvas.amplitudeRatio;
        } else {
            // 縦長デバイス
            canvas.width = window.innerWidth * AppConfig.canvas.amplitudeRatio;
            canvas.height = window.innerWidth * AppConfig.canvas.amplitudeRatio;
        }
        
        DrawingController.updateAndDraw();
    }
    
    /**
     * 描画を更新
     */
    static updateAndDraw() {
        const canvasElement = DOMElements.canvas;
        const svgContainer = DOMElements.svgContainer;
        const params = ParameterManager.getCurrentParameters();
        
        // SVGモードで描画（Canvas描画は無効化）
        canvasElement.style.display = 'none';
        svgContainer.style.display = 'block';
        
        SVGRenderer.drawLissajousTrochoid(
            params.R, params.r, params.D, params.N, 
            params.a, params.b, params.M
        );
    }
}

// ===================================
// 8. イベント管理クラス
// ===================================

/**
 * イベントリスナーの管理を行うクラス
 */
class EventManager {
    /**
     * 全てのイベントリスナーを初期化
     */
    static initializeEventListeners() {
        EventManager.setupParameterEvents();
        EventManager.setupColorEvents();
        EventManager.setupControlEvents();
        EventManager.setupCanvasEvents();
        EventManager.setupZoomPanEvents();
        EventManager.setupDownloadEvents();
        EventManager.setupWindowEvents();
    }
    
    /**
     * パラメータ関連のイベントを設定
     */
    static setupParameterEvents() {
        // ランダムパラメータ生成
        DOMElements.controls.randomizeParams.addEventListener('click', function() {
            const randomParams = ParameterManager.generateRandomParameters();
            
            ParameterManager.syncAndTrigger('RValueDisplay', 'RValue', randomParams.R);
            ParameterManager.syncAndTrigger('rValueDisplay', 'rValue', randomParams.r);
            ParameterManager.syncAndTrigger('DValueDisplay', 'DValue', randomParams.D);
            ParameterManager.syncAndTrigger('NValueDisplay', 'NValue', randomParams.N);
            ParameterManager.syncAndTrigger('aValueDisplay', 'aValue', randomParams.a);
            ParameterManager.syncAndTrigger('bValueDisplay', 'bValue', randomParams.b);
            ParameterManager.syncAndTrigger('MValueDisplay', 'MValue', randomParams.M);
            
            DrawingController.updateAndDraw();
        });
        
        // a=b ボタン
        DOMElements.controls.aEqualB.addEventListener("click", function() {
            const aValue = DOMElements.params.a.input.value;
            ParameterManager.syncAndTrigger('bValueDisplay', 'bValue', aValue);
            DrawingController.updateAndDraw();
        });
        
        // a=-b ボタン
        DOMElements.controls.aEqualMinusB.addEventListener("click", function() {
            const aValue = DOMElements.params.a.input.value;
            ParameterManager.syncAndTrigger('bValueDisplay', 'bValue', -aValue);
            DrawingController.updateAndDraw();
        });
        
        // パラメータ保存・読み込み
        DOMElements.controls.saveParams.addEventListener("click", ParameterManager.saveParameters);
        DOMElements.controls.loadParams.addEventListener("click", ParameterManager.loadParameters);
    }
    
    /**
     * 色関連のイベントを設定
     */
    static setupColorEvents() {
        // ランダム色生成
        DOMElements.controls.randomizeColors.addEventListener('click', function() {
            const colorScheme = ColorManager.generateRandomColorScheme();
            
            DOMElements.colors.inner.value = colorScheme.inner;
            DOMElements.colors.outer.value = colorScheme.outer;
            DOMElements.colors.line.value = colorScheme.line;
            
            DrawingController.updateAndDraw();
        });
    }
    
    /**
     * 制御関連のイベントを設定
     */
    static setupControlEvents() {
        // 印字チェックボックス
        DOMElements.controls.printCheckbox.addEventListener('click', function() {
            DrawingController.updateAndDraw();
        });
        
        // ツイートボタン
        DOMElements.controls.tweetButton.addEventListener('click', function() {
            const text = encodeURIComponent(`曼荼羅エクストリーム(仮名)を使ってみよう！
リサージュ x トロコイド曲線が簡単に描けます！
#曼荼羅エクストリーム`);
            const url = encodeURIComponent("https://lissajoustrochoiddrawingtool.onrender.com/Top");
            window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
        });
    }
    
    /**
     * キャンバス関連のイベントを設定（旧Canvas用 - 現在は非使用）
     */
    static setupCanvasEvents() {
        // 現在はSVGを使用しているため、この関数は空にする
        // 将来的にCanvas描画を復活させる場合のために残している
    }
    
    /**
     * ズーム・パン関連のイベントを設定
     */
    static setupZoomPanEvents() {
        const svgContainer = DOMElements.svgContainer;
        
        // ズームボタンのイベント
        DOMElements.zoom.zoomIn.addEventListener('click', () => {
            const newScale = DrawingState.scale + AppConfig.zoom.zoomStep;
            ZoomPanManager.setZoom(newScale);
        });
        
        DOMElements.zoom.zoomOut.addEventListener('click', () => {
            const newScale = DrawingState.scale - AppConfig.zoom.zoomStep;
            ZoomPanManager.setZoom(newScale);
        });
        
        DOMElements.zoom.zoomReset.addEventListener('click', () => {
            ZoomPanManager.reset();
        });
        
        // SVGコンテナでのマウスホイール（ズーム）
        svgContainer.addEventListener('wheel', function(event) {
            event.preventDefault();
            
            const rect = svgContainer.getBoundingClientRect();
            const mouseX = event.clientX - rect.left;
            const mouseY = event.clientY - rect.top;
            
            const zoomIn = event.deltaY < 0;
            const zoomFactor = 1 + AppConfig.zoom.zoomStep;
            const newScale = zoomIn ? DrawingState.scale * zoomFactor : DrawingState.scale / zoomFactor;
            
            ZoomPanManager.setZoom(newScale, event.clientX, event.clientY);
        });
        
        // マウスドラッグ（パン）
        svgContainer.addEventListener('mousedown', function(event) {
            event.preventDefault();
            DrawingState.isDragging = true;
            DrawingState.lastPosition = { x: event.clientX, y: event.clientY };
            svgContainer.style.cursor = 'grabbing';
        });
        
        document.addEventListener('mouseup', function(event) {
            if (DrawingState.isDragging) {
                DrawingState.isDragging = false;
                DrawingState.lastPosition = null;
                svgContainer.style.cursor = 'grab';
            }
        });
        
        document.addEventListener('mousemove', function(event) {
            if (DrawingState.isDragging) {
                const dx = event.clientX - DrawingState.lastPosition.x;
                const dy = event.clientY - DrawingState.lastPosition.y;
                
                ZoomPanManager.pan(dx, dy);
                
                DrawingState.lastPosition = { x: event.clientX, y: event.clientY };
            }
        });
        
        // タッチイベント（ピンチズーム・タッチパン）
        let initialTouchDistance = 0;
        let initialScale = 1;
        
        svgContainer.addEventListener('touchstart', function(event) {
            event.preventDefault();
            
            if (event.touches.length === 1) {
                // 1本指 - パン開始
                DrawingState.isDragging = true;
                const touch = event.touches[0];
                DrawingState.lastPosition = { x: touch.clientX, y: touch.clientY };
            } else if (event.touches.length === 2) {
                // 2本指 - ピンチズーム開始
                DrawingState.isDragging = false;
                const touch1 = event.touches[0];
                const touch2 = event.touches[1];
                initialTouchDistance = ZoomPanManager.getTouchDistance(touch1, touch2);
                initialScale = DrawingState.scale;
            }
        });
        
        svgContainer.addEventListener('touchmove', function(event) {
            event.preventDefault();
            
            if (event.touches.length === 1 && DrawingState.isDragging) {
                // 1本指 - パン
                const touch = event.touches[0];
                const dx = touch.clientX - DrawingState.lastPosition.x;
                const dy = touch.clientY - DrawingState.lastPosition.y;
                
                ZoomPanManager.pan(dx, dy);
                
                DrawingState.lastPosition = { x: touch.clientX, y: touch.clientY };
            } else if (event.touches.length === 2) {
                // 2本指 - ピンチズーム
                const touch1 = event.touches[0];
                const touch2 = event.touches[1];
                const currentDistance = ZoomPanManager.getTouchDistance(touch1, touch2);
                
                if (initialTouchDistance > 0) {
                    const scaleRatio = currentDistance / initialTouchDistance;
                    const newScale = initialScale * scaleRatio;
                    
                    const centerX = (touch1.clientX + touch2.clientX) / 2;
                    const centerY = (touch1.clientY + touch2.clientY) / 2;
                    
                    ZoomPanManager.setZoom(newScale, centerX, centerY);
                }
            }
        });
        
        svgContainer.addEventListener('touchend', function(event) {
            event.preventDefault();
            
            if (event.touches.length === 0) {
                DrawingState.isDragging = false;
                DrawingState.lastPosition = null;
                initialTouchDistance = 0;
            } else if (event.touches.length === 1) {
                // 2本指から1本指に変わった場合
                initialTouchDistance = 0;
                DrawingState.isDragging = true;
                const touch = event.touches[0];
                DrawingState.lastPosition = { x: touch.clientX, y: touch.clientY };
            }
        });
        
        // ダブルタップでズームリセット
        let lastTapTime = 0;
        svgContainer.addEventListener('touchend', function(event) {
            const currentTime = new Date().getTime();
            const tapLength = currentTime - lastTapTime;
            
            if (tapLength < 500 && tapLength > 0) {
                // ダブルタップ検出
                ZoomPanManager.reset();
            }
            
            lastTapTime = currentTime;
        });
    }
    
    /**
     * ダウンロード関連のイベントを設定
     */
    static setupDownloadEvents() {
        // SVGダウンロード
        DOMElements.controls.downloadSVG.addEventListener('click', async (e) => {
            e.preventDefault();
            await FileExportManager.updateDownloadLink('svg');
            EventManager.triggerDownload(e.target);
        });
        
        // JPGダウンロード
        DOMElements.controls.downloadJPG.addEventListener('click', async (e) => {
            e.preventDefault();
            await FileExportManager.updateDownloadLink('jpg');
            EventManager.triggerDownload(e.target);
        });
        
        // PNGダウンロード
        DOMElements.controls.downloadPNG.addEventListener('click', async (e) => {
            e.preventDefault();
            await FileExportManager.updateDownloadLink('png');
            EventManager.triggerDownload(e.target);
        });
    }
    
    /**
     * ダウンロードを実行
     * @param {HTMLElement} link ダウンロードリンク要素
     */
    static triggerDownload(link) {
        if (link.href && link.href !== window.location.href) {
            const a = document.createElement('a');
            a.href = link.href;
            a.download = link.download;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    }
    
    /**
     * ウィンドウ関連のイベントを設定
     */
    static setupWindowEvents() {
        window.addEventListener('load', DrawingController.resizeCanvas);
        window.addEventListener('resize', DrawingController.resizeCanvas);
    }
}

// ===================================
// 9. アプリケーション初期化
// ===================================

/**
 * アプリケーションの初期化と起動
 */
class App {
    /**
     * アプリケーションを初期化
     */
    static initialize() {
        // DOM要素を初期化
        DOMElements.init();
        
        // キャンバスサイズを設定
        DOMElements.canvas.width = DOMElements.canvas.offsetWidth;
        DOMElements.canvas.height = DOMElements.canvas.offsetHeight;
        
        // イベントリスナーを設定
        EventManager.initializeEventListeners();
        
        // グローバル関数をエクスポート（既存コードとの互換性のため）
        window.syncValue = ParameterManager.syncValue;
        window.updateAndDraw = DrawingController.updateAndDraw;
        
        console.log('曼荼羅エクストリーム(仮名) v1.07 - 初期化完了');
    }
}

// ===================================
// 10. アプリケーション起動
// ===================================

// DOMの読み込み完了後にアプリケーションを初期化
document.addEventListener('DOMContentLoaded', App.initialize);