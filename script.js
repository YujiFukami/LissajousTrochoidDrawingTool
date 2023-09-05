const canvas = document.getElementById('lissajousCanvas');
canvas.width = canvas.offsetWidth;  // 実際の描画幅をCSSの幅に合わせる
canvas.height = canvas.offsetHeight; // 実際の描画高さをCSSの高さに合わせる
const ctx = canvas.getContext('2d');
const RInput = document.getElementById('RValue');
const rInput = document.getElementById('rValue');
const DInput = document.getElementById('DValue');
const NInput = document.getElementById('NValue');
const aInput = document.getElementById('aValue');
const bInput = document.getElementById('bValue');
const MInput = document.getElementById('MValue');
const PointCountInput = document.getElementById('PointCountValue');

// チェックボックスの状態を取得
const checkbox = document.getElementById('print-checkbox');

const A = canvas.width / 2 * 0.8;  // Adjusting amplitude based on the canvas size
const B = canvas.height / 2 * 0.8;
let offsetX = 0;
let offsetY = 0;
let isDragging = false;
let lastPosition = null;

const innerColorInput = document.getElementById('innerColor');
const outerColorInput = document.getElementById('outerColor');
const lineColorInput = document.getElementById('lineColor');
const lineWidthInput = document.getElementById('lineWidth');

let scale = 1;  // キャンバスの拡大・縮小のスケール。1はデフォルト（拡大・縮小なし）。

// 線のxy座標を計算する関数
function calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, B, M = 100, PointCount = 10000) {
    // Constants
    const Pi = Math.PI;

    // Adjustments
    let CenterX = 300;
    let CenterY = 350;
    let Rd = Rin / dbyr;
    let dTheta = 2 * Pi / M * N;
    
    let LCM_R;
    let KaitenKaisu;

    if (Number.isInteger(Rout) && Number.isInteger(Rin)) {
        LCM_R = lcm(Rout, Rin);
        KaitenKaisu = LCM_R / Rout;
        PointCount = M * KaitenKaisu;
    }

    let points = [];
    for (let I = 0; I <= PointCount + 1; I++) {
        let Theta = dTheta * I;

        let x = CenterX + (Rout - Rin) * Math.cos(a * Theta) + Rd * Math.cos((Rout - Rin) / Rin * Theta);
        let y = CenterY + (Rout - Rin) * Math.sin(B * Theta) - Rd * Math.sin((Rout - Rin) / Rin * Theta);

        points.push({ x, y });
    }

    return points;
}

// Helper function to calculate the greatest common divisor
function gcd(a, b) {
    if (!b) {
        return a;
    }

    return gcd(b, a % b);
}

// Helper function to calculate the least common multiple
function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
}

// Example usage
const result = calculateLissajousTrochoid(5, 3, 2, 4, 1, 2);
console.log(result);

function drawLissajousTrochoid(Rout, Rin, dbyr, N, a, B, M = 100, PointCount = 10000){
    // 現在のキャンバスの状態を保存
    ctx.save();

    // キャンバスの拡大・縮小を適用
    ctx.scale(scale, scale);

    const innerColor = innerColorInput.value;
    const outerColor = outerColorInput.value;
    const lineColor = lineColorInput.value;
    const lineWidth = parseFloat(lineWidthInput.value);

    // グラデーションの作成
    let offsetXcolor = canvas.width/2
    let offsetYcolor= canvas.width/2
    const gradient = ctx.createRadialGradient(offsetXcolor, offsetYcolor, 0, offsetXcolor, offsetYcolor, canvas.width /2);
    gradient.addColorStop(0, innerColor);
    gradient.addColorStop(1, outerColor);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height); 

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = lineWidth;   
    
    const points = calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, B, M , PointCount);

    // 最大および最小のxとyの座標を取得
    let maxX = -Infinity;
    let minX = Infinity;
    let maxY = -Infinity;
    let minY = Infinity;

    for (const point of points) {
        maxX = Math.max(maxX, point.x);
        minX = Math.min(minX, point.x);
        maxY = Math.max(maxY, point.y);
        minY = Math.min(minY, point.y);
    }

    const margin = 0.05;  // 5%の余白
    const scaleX = (canvas.width * (1 - 2 * margin)) / (maxX - minX);
    const scaleY = (canvas.height * (1 - 2 * margin)) / (maxY - minY);
    const finalScale = Math.min(scaleX, scaleY);  

    const adjustedOffsetX = canvas.width * margin - minX * finalScale;
    const adjustedOffsetY = canvas.height * margin - minY * finalScale;

    ctx.beginPath();
    for (const point of points) {
        const adjustedX = point.x * finalScale + adjustedOffsetX;
        const adjustedY = point.y * finalScale + adjustedOffsetY;
        ctx.lineTo(adjustedX, adjustedY);
    }
    // ctx.closePath();
    ctx.stroke();    

    ctx.clip();

    ctx.restore();

    // フォントサイズをキャンバスの高さに対して3%に設定
    const fontSize = canvas.height * 0.02;

    // 描画したいテキストの設定
    const text = `R: ${Rout}, r: ${Rin}, D: ${dbyr}, N: ${N}, a: ${a}, b: ${B}, M: ${M}`;

    // フォントスタイルの設定
    ctx.font = `${fontSize}px Arial`;
    ctx.fillStyle = "black";  // 文字色

    // テキストのサイズを計算
    const textWidth = ctx.measureText(text).width;

    // テキストの位置（右下隅に配置）
    const x = canvas.width - textWidth - 10;  // 10はマージン
    const y = canvas.height - 10;  // 10はマージン

    // テキストの描画
    ctx.fillText(text, x, y);    
}


// ダウンロード関連
// function updateDownloadLink() {
//     const downloadLink = document.getElementById('downloadLink');
//     const scaleFactor = 10; // オリジナルのキャンバスのサイズに対するスケールファクター

//     // オフスクリーンキャンバスを作成
//     let offscreenCanvas = document.createElement("canvas");
//     offscreenCanvas.width = canvas.width * scaleFactor;
//     offscreenCanvas.height = canvas.height * scaleFactor;
//     let offscreenCtx = offscreenCanvas.getContext("2d");

//     // アンチエイリアシングを有効にする
//     offscreenCtx.imageSmoothingEnabled = true;
//     offscreenCtx.imageSmoothingQuality = 'high';  // 'high', 'medium', or 'low'

//     // 現在のcanvasの内容をオフスクリーンcanvasに拡大描画
//     offscreenCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, offscreenCanvas.width, offscreenCanvas.height);

//     // オフスクリーンcanvasの内容を高品質のJPEG形式で取得
//     const dataURL = offscreenCanvas.toDataURL('image/jpeg', 1.0);
//     downloadLink.href = dataURL;
//     downloadLink.download = "lissajous.jpg";
// }

// document.getElementById('downloadLink').addEventListener('click', updateDownloadLink); // ダウンロードリンクのクリック時に高解像度画像生成処理を実行する

//ダウンロード
function updateDownloadLink(format, quality=0) {
    const scaleFactor = 5;
    const svg = document.getElementById('lissajous-svg');
    const downloadLink = document.getElementById(`downloadLink${format.toUpperCase()}`);

    if (format === 'svg') {
        // SVGファイルとして出力
        const serializer = new XMLSerializer();
        const svgString = serializer.serializeToString(svg);
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        downloadLink.href = url;
        downloadLink.download = 'lissajous.svg';
    } else {
        const canvas = document.createElement("canvas");
        const svgElement = document.getElementById('lissajous-svg');
        const xml = new XMLSerializer().serializeToString(svgElement);
        
        const img = new Image();
        const svgData = new XMLSerializer().serializeToString(svg);
        const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
        const svgUrl = URL.createObjectURL(svgBlob);

        img.onload = function () {
            console.log("Image loaded");  // このログが表示されるか？
            if(quality != 0) {
                canvas.width = quality;
                canvas.height = quality;
                console.log("高画質" + quality);
            } else {
                // canvas.width = img.width;
                // canvas.height = img.height;
                canvas.width = 2000;
                canvas.height = 2000;
                console.log("通常 " + canvas.width);
            }

            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataURL = canvas.toDataURL(`image/${format}`, 1.0);
            
            const filename =  getfilename();

            fetch(dataURL)
            .then(res => res.blob())
            .then(blob => {
                const url = URL.createObjectURL(blob);
                downloadLink.href = url;
                // downloadLink.download = `lissajous.${format}`;
                downloadLink.download = filename +`.${format}`;
                console.log(downloadLink.href);  // このログが表示されるか？何らかのデータが含まれているか？
                // downloadLink.click(); // この行をコメントアウトしています
                // URL.revokeObjectURL(url);  // この行もコメントアウトしています
            });

            // console.log(dataURL);  // このログが表示されるか？何らかのデータが含まれているか？
            // downloadLink.href = dataURL;
            // downloadLink.download = `lissajous.${format}`;
            // // downloadLink.click();  // プログラム的にクリックイベントを発火
            // URL.revokeObjectURL(svgUrl);
        };

        img.src = svgUrl;
    }
}

// 各ボタンにイベントリスナーを追加
document.getElementById('downloadLinkSVG').addEventListener('click', () => updateDownloadLink('svg'));
document.getElementById('downloadLinkJPG').addEventListener('click', () => updateDownloadLink('jpg'));
document.getElementById('downloadLinkPNG').addEventListener('click', () => updateDownloadLink('png'));
// document.getElementById('downloadLinkJPG-high').addEventListener('click', () => updateDownloadLink('jpg',0));
// document.getElementById('downloadLinkPNG-high').addEventListener('click', () => updateDownloadLink('png',0));

// 画像として出力する際のファイル名を作成
function getfilename(){
    const R = parseFloat(RInput.value);
    const r = parseFloat(rInput.value);
    const D = parseFloat(DInput.value);
    const N = parseInt(NInput.value, 10);
    const a = parseFloat(aInput.value);
    const b = parseFloat(bInput.value);
    const M = parseInt(MInput.value, 10);    
    const text = `R${R}_r${r}_D${D}_N${N}_a${a}_b${b}_M${M}`;
    return text
}
    


// 設定パラメータに基づいて再描画
function updateAndDraw() {

    const canvasElement = document.getElementById('lissajousCanvas');
    const svgContainer = document.getElementById('svgContainer');

    // Canvasの場合
    // ctx.save();
    // ctx.clearRect(0, 0, canvas.width, canvas.height);
    // ctx.translate(offsetX, offsetY);
    // ctx.scale(scale, scale);

    const R = parseFloat(RInput.value);
    const r = parseFloat(rInput.value);
    const D = parseFloat(DInput.value);
    const N = parseInt(NInput.value, 10);
    const a = parseFloat(aInput.value);
    const b = parseFloat(bInput.value);
    const M = parseInt(MInput.value, 10);
    const PointCount = parseInt(PointCountInput.value, 10);
    
    if (true) {
        canvasElement.style.display = 'none'; // canvasを非表示
        svgContainer.style.display = 'block'; // SVGを表示
        drawLissajousTrochoidSVG(R, r, D, N, a, b, M, PointCount);
    } else {
        canvasElement.style.display = 'block'; // canvasを表示
        svgContainer.style.display = 'none'; // SVGを非表示
        drawLissajousTrochoid(R, r, D, N, a, b, M, PointCount);
    }
    
    // 以下をコメントアウト
    // ctx.restore();
}

// drawLissajousTrochoidSVG関数内で
// SVG要素をDOMに追加する部分
// この例ではbody要素に追加していますが、
// 必要に応じて適切な位置に追加してください。
// document.body.appendChild(svg);

// 背景用のランダムな薄い色を返す関数
function generateRandomLightColor() {
    let color = '#';
    for (let i = 0; i < 3; i++) {
        // (255 - 155)から255の範囲の整数を取得する
        const value = Math.floor(Math.random() * (255 - 155 +1)) + 155;
        const component = value.toString(16).toUpperCase().padStart(2, '0'); // 16進数に変換し、2桁になるように0でパディングする
        color += component;
    }
    return color;
}

// 線用のランダムな濃い色を返す関数
function generateRandomDarkColor() {
    let color = '#';
    for (let i = 0; i < 3; i++) {
        // 0から100の範囲の整数を取得する
        const value = Math.floor(Math.random() * 100);
        const component = value.toString(16).toUpperCase().padStart(2, '0'); // 16進数に変換し、2桁になるように0でパディングする
        color += component;
    }
    return color;
}
// 完全にランダムに色を決定する//Ver1.06追加 結局使わない
function generateRandomColor() {
    let color = '#';
    for (let i = 0; i < 3; i++) {
        // 0から100の範囲の整数を取得する
        const value = Math.floor(Math.random() * 255);
        const component = value.toString(16).toUpperCase().padStart(2, '0'); // 16進数に変換し、2桁になるように0でパディングする
        color += component;
    }
    return color;
}

// 「おまかせ」ボタンのクリックイベントに結び付ける
document.getElementById('randomizeColors').addEventListener('click', function() {
    if (Math.random() < 0.5) {//Ver1.07
        // 50%の確率でこのブロックが実行される
        innerColorInput.value = generateRandomLightColor();
        outerColorInput.value = generateRandomLightColor();
        lineColorInput.value = generateRandomDarkColor();
    } else {
        // 50%の確率でこのブロックが実行される
        innerColorInput.value = generateRandomDarkColor();
        outerColorInput.value = generateRandomDarkColor();
        lineColorInput.value = generateRandomLightColor();
    }
    
    updateAndDraw(); // 描画を更新
});


// ボタンがクリックされたときの動作を定義
document.getElementById("a-equal-b").addEventListener("click", function() {
    const aValue = document.getElementById("aValue").value;
    document.getElementById("bValue").value = aValue;

    // 既存の関数を使用してディスプレイを更新    
    syncAndTrigger('bValueDisplay', 'bValue', aValue);
    updateAndDraw();
});

document.getElementById("a-equal--b").addEventListener("click", function() {
    const aValue = document.getElementById("aValue").value;
    document.getElementById("bValue").value = -aValue;

    // 既存の関数を使用してディスプレイを更新
    syncAndTrigger('bValueDisplay', 'bValue', -aValue);
    updateAndDraw();
});

// ウィンドウが読み込まれたときやリサイズされたときにキャンバスのサイズを更新する
window.addEventListener('load', resizeCanvas);
window.addEventListener('resize', resizeCanvas);

function resizeCanvas() {
    const canvas = document.getElementById('lissajousCanvas');

    if (window.innerWidth > window.innerHeight) {
        // 横長のデバイスの場合
        canvas.width = window.innerHeight * 0.8;
        canvas.height = window.innerHeight * 0.8;
    } else {
        // 縦長のデバイスの場合
        canvas.width = window.innerWidth * 0.8;
        canvas.height = window.innerWidth * 0.8;
    }
    
    updateAndDraw(); // キャンバスのサイズを変更した後に再描画
}

canvas.addEventListener('wheel', function(event) {
    event.preventDefault();
    const scaleFactor = 1.1;
    const mouseX = event.clientX - canvas.getBoundingClientRect().left;
    const mouseY = event.clientY - canvas.getBoundingClientRect().top;

    const prevScale = scale;

    if (event.deltaY > 0 && scale > 1) {
        scale /= scaleFactor;
    } else if (event.deltaY < 0) {
        scale *= scaleFactor;
    }

    // マウスの位置を中心に拡大・縮小
    offsetX += mouseX - mouseX * (scale / prevScale);
    offsetY += mouseY - mouseY * (scale / prevScale);

    // ズームが1以下の場合は、デフォルトのオフセットにリセット
    if (scale <= 1) {
        scale = 1;
        offsetX = 0;
        offsetY = 0;
    }

    updateAndDraw();
});


canvas.addEventListener('mousedown', function(event) {
    isDragging = true;
    lastPosition = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener('mouseup', function(event) {
    isDragging = false;
    lastPosition = null;
});

canvas.addEventListener('mousemove', function(event) {
    if (isDragging) {
        const dx = event.clientX - lastPosition.x;
        const dy = event.clientY - lastPosition.y;

        // 新しいオフセットを計算
        const newOffsetX = offsetX + dx;
        const newOffsetY = offsetY + dy;

        // オフセットの制約を設定
        offsetX = Math.min(Math.max(newOffsetX, canvas.width * (1 - scale)), 0);
        offsetY = Math.min(Math.max(newOffsetY, canvas.height * (1 - scale)), 0);

        lastPosition = { x: event.clientX, y: event.clientY };

        updateAndDraw();
    }
});

canvas.addEventListener('mouseout', function(event) {
    isDragging = false;
    lastPosition = null;
});

// ツイート機能
document.getElementById('tweetButton').addEventListener('click', function() {
    const text = encodeURIComponent(`曼荼羅エクストリーム(仮名)を使ってみよう！
リサージュ x トロコイド曲線が簡単に描けます！
#曼荼羅エクストリーム`);
    const url = encodeURIComponent("https://lissajoustrochoiddrawingtool.onrender.com/Top");
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
});


// 一時保存
document.getElementById("save-parameter").addEventListener("click", function() {
    const parameters = {
        R: document.getElementById("RValue").value,
        r: document.getElementById("rValue").value,
        D: document.getElementById("DValue").value,
        N: document.getElementById("NValue").value,
        a: document.getElementById("aValue").value,
        b: document.getElementById("bValue").value,
        M: document.getElementById("MValue").value,
        PointCount: document.getElementById("PointCountValue").value,
    };
    localStorage.setItem("savedParameters", JSON.stringify(parameters));
});

// 呼び出し
document.getElementById("load-parameter").addEventListener("click", function() {
    const savedParameters = JSON.parse(localStorage.getItem("savedParameters"));
    
    if (!savedParameters) {
        // 何も保存されていない場合は何もしない
        return;
    }
    
    document.getElementById("RValue").value = savedParameters.R;
    document.getElementById("rValue").value = savedParameters.r;
    document.getElementById("DValue").value = savedParameters.D;
    document.getElementById("NValue").value = savedParameters.N;
    document.getElementById("aValue").value = savedParameters.a;
    document.getElementById("bValue").value = savedParameters.b;
    document.getElementById("MValue").value = savedParameters.M;
    document.getElementById("PointCountValue").value = savedParameters.PointCount;
    
    // ラベルとスライダーを更新する関数（もしあれば）

    syncAndTrigger('RValueDisplay', 'RValue', savedParameters.R);
    syncAndTrigger('rValueDisplay', 'rValue', savedParameters.r);
    syncAndTrigger('DValueDisplay', 'DValue', savedParameters.D);
    syncAndTrigger('NValueDisplay', 'NValue', savedParameters.N);
    syncAndTrigger('aValueDisplay', 'aValue', savedParameters.a);
    syncAndTrigger('bValueDisplay', 'bValue', savedParameters.b);
    syncAndTrigger('MValueDisplay', 'MValue', savedParameters.M);    
    syncAndTrigger('PointCountValueDisplay', 'PointCountValue', savedParameters.PointCount);    
    
    // キャンバスを再描画する関数（もしあれば）
    updateAndDraw();
});

// パラメータの手動値書き換え
function syncValue(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.value = value;
    }
}

// 数字おまかせ
document.getElementById("randomize-parameter").addEventListener("click", function() {
    // Randomize parameters
    var R = Math.floor(Math.random() * 100) + 1;
    var r = Math.floor(Math.random() * 100) + 1;
    var D = Math.random() * 20 + 0.01;
    var N = Math.floor(Math.random() * 100) + 1;
    var a = Math.random() * 20 - 10;
    var x = (Math.floor(Math.random() * 5) + 1)*(Math.floor(Math.random() * 5) + 1)+1;
    var b = a / x;
    if(x==1 && Math.random()<0.5){
        b = b + 0.001;
    }
    var M = Math.floor(Math.random() * 901) + 100;
    
    // Update labels and sliders
    syncAndTrigger('RValueDisplay', 'RValue', R);
    syncAndTrigger('rValueDisplay', 'rValue', r);
    syncAndTrigger('DValueDisplay', 'DValue', D);
    syncAndTrigger('NValueDisplay', 'NValue', N);
    syncAndTrigger('aValueDisplay', 'aValue', a);
    syncAndTrigger('bValueDisplay', 'bValue', b);
    syncAndTrigger('MValueDisplay', 'MValue', M);
    
    // Redraw the canvas
    updateAndDraw();
});

// パラメータの手動値書き換え
function syncAndTrigger(textId, sliderId, value) {
    const textElement = document.getElementById(textId);
    const sliderElement = document.getElementById(sliderId);

    if (textElement && sliderElement) {
        textElement.value = value;
        sliderElement.value = value;
        
        // Trigger the oninput event manually
        textElement.dispatchEvent(new Event('input'));
        sliderElement.dispatchEvent(new Event('input'));
    }
}

// SVGでの描画
function drawLissajousTrochoidSVG(Rout, Rin, dbyr, N, a, B, M = 100, PointCount = 10000){
    const svgContainer = document.getElementById('svgContainer');

    //既存のSVG要素を削除
    while (svgContainer.firstChild) {
        svgContainer.removeChild(svgContainer.firstChild);
    }

    const innerColor = innerColorInput.value;
    const outerColor = outerColorInput.value;
    const lineColor = lineColorInput.value;
    const lineWidth = parseFloat(lineWidthInput.value); // 線の太さを取得
    const points = calculateLissajousTrochoid(Rout, Rin, dbyr, N, a, B, M , PointCount);

    // 最大および最小のxとyの座標を取得
    let maxX = -Infinity;
    let minX = Infinity;
    let maxY = -Infinity;
    let minY = Infinity;

    for (const point of points) {
        maxX = Math.max(maxX, point.x);
        minX = Math.min(minX, point.x);
        maxY = Math.max(maxY, point.y);
        minY = Math.min(minY, point.y);
    }

    const margin = 0.05;  // 5%の余白
    const svgWidth = canvas.width;
    const svgHeight = canvas.height;
    const scaleX = (svgWidth * (1 - 2 * margin)) / (maxX - minX);
    const scaleY = (svgHeight * (1 - 2 * margin)) / (maxY - minY);
    const finalScale = Math.min(scaleX, scaleY);  
    const adjustedOffsetX = svgWidth * margin - minX * finalScale;
    const adjustedOffsetY = svgHeight * margin - minY * finalScale;

    // SVG要素を作成
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttributeNS(null, 'width', svgWidth);
    svg.setAttributeNS(null, 'height', svgHeight);

    // 背景と外枠を描画
    drawBackground(svg, svgNS, svgWidth, svgHeight, innerColor, outerColor);

    // パスデータを作成
    let pathData = '';
    for (const point of points) {
        const adjustedX = point.x * finalScale + adjustedOffsetX;
        const adjustedY = point.y * finalScale + adjustedOffsetY;
        pathData += `${adjustedX},${adjustedY} `;
    }

    // パス要素を作成
    const path = document.createElementNS(svgNS, 'polyline');
    path.setAttributeNS(null, 'points', pathData);
    path.setAttributeNS(null, 'fill', 'none');
    path.setAttributeNS(null, 'stroke', lineColor);
    path.setAttributeNS(null, 'stroke-width', lineWidth);

    // パス要素をSVGに追加
    svg.appendChild(path);

    // テキスト要素を作成
    const fontSize = svgHeight * 0.02;
    const text = `R: ${Rout}, r: ${Rin}, D: ${dbyr}, N: ${N}, a: ${a}, b: ${B}, M: ${M}, X:@aero_iki`;
    const textElement = document.createElementNS(svgNS, 'text');
    textElement.setAttributeNS(null, 'x', svgWidth - 10);
    textElement.setAttributeNS(null, 'y', svgHeight - 10);
    textElement.setAttributeNS(null, 'font-size', fontSize);
    textElement.setAttributeNS(null, 'text-anchor', 'end');
    textElement.textContent = text;

    // テキスト要素をSVGに追加
    // チェックボックスがチェックされているかどうか
    if (checkbox.checked) {
        svg.appendChild(textElement);
    }

    // 既存のSVG要素を削除
    const existingSVG = document.getElementById('lissajous-svg');
    if (existingSVG) {
        document.body.removeChild(existingSVG);
    }

    // SVG要素をDOMに追加
    svg.setAttribute('id', 'lissajous-svg');
    document.body.appendChild(svg);

    svgContainer.innerHTML = ''; // 既存のSVG要素をクリア
    svgContainer.appendChild(svg); // 新しいSVG要素を追加
    
}

function drawBackground(svg, svgNS, svgWidth, svgHeight, innerColor, outerColor) {
    // グラデーションの背景を作成
    const defs = document.createElementNS(svgNS, "defs");
    const radialGradient = document.createElementNS(svgNS, "radialGradient");
    radialGradient.setAttributeNS(null, 'id', 'backgroundRadialGradient');
    radialGradient.setAttributeNS(null, 'cx', '50%');
    radialGradient.setAttributeNS(null, 'cy', '50%');
    radialGradient.setAttributeNS(null, 'r', '50%');
    
    const stop1 = document.createElementNS(svgNS, "stop");
    stop1.setAttributeNS(null, 'offset', '0%');
    stop1.setAttributeNS(null, 'stop-color', innerColor);
    
    const stop2 = document.createElementNS(svgNS, "stop");
    stop2.setAttributeNS(null, 'offset', '100%');
    stop2.setAttributeNS(null, 'stop-color', outerColor);

    radialGradient.appendChild(stop1);
    radialGradient.appendChild(stop2);
    defs.appendChild(radialGradient);
    svg.appendChild(defs);

    const backgroundRect = document.createElementNS(svgNS, 'rect');
    backgroundRect.setAttributeNS(null, 'width', svgWidth);
    backgroundRect.setAttributeNS(null, 'height', svgHeight);
    backgroundRect.setAttributeNS(null, 'fill', 'url(#backgroundRadialGradient)');
    svg.appendChild(backgroundRect);

    // 外枠を追加
    const outerRect = document.createElementNS(svgNS, 'rect');
    outerRect.setAttributeNS(null, 'width', svgWidth);
    outerRect.setAttributeNS(null, 'height', svgHeight);
    outerRect.setAttributeNS(null, 'fill', 'none');
    outerRect.setAttributeNS(null, 'stroke', 'black');
    outerRect.setAttributeNS(null, 'stroke-width', '2');
    svg.appendChild(outerRect);
}

// click イベントリスナーを追加
checkbox.addEventListener('click', function() {
    updateAndDraw();    
});
