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
    const gradient = ctx.createRadialGradient(offsetX, offsetY, 0, offsetX, offsetY, canvas.width / 2);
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

    const margin = 0.03;  // 3%の余白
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

    // ctx.fillStyle = lineColor;
    
    // const fillOption = document.querySelector('input[name="fillOption"]:checked').value;
    // if (fillOption === 'fill') {
    //     ctx.fillRect(0, 0, canvas.width, canvas.height);
    // }

    ctx.restore();
}

// function updateDownloadLink() {
//     const downloadLink = document.getElementById('downloadLink');
//     const dataURL = canvas.toDataURL('image/jpeg');
//     downloadLink.href = dataURL;
//     downloadLink.download = "lissajous.jpg";  // ファイルの拡張子を .png から .jpg に変更
// }

function updateDownloadLink() {
    const downloadLink = document.getElementById('downloadLink');
    const scaleFactor = 10; // オリジナルのキャンバスのサイズに対するスケールファクター

    // オフスクリーンキャンバスを作成
    let offscreenCanvas = document.createElement("canvas");
    offscreenCanvas.width = canvas.width * scaleFactor;
    offscreenCanvas.height = canvas.height * scaleFactor;
    let offscreenCtx = offscreenCanvas.getContext("2d");

    // アンチエイリアシングを有効にする
    offscreenCtx.imageSmoothingEnabled = true;
    offscreenCtx.imageSmoothingQuality = 'high';  // 'high', 'medium', or 'low'

    // 現在のcanvasの内容をオフスクリーンcanvasに拡大描画
    offscreenCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, offscreenCanvas.width, offscreenCanvas.height);

    // オフスクリーンcanvasの内容を高品質のJPEG形式で取得
    const dataURL = offscreenCanvas.toDataURL('image/jpeg', 1.0);
    downloadLink.href = dataURL;
    downloadLink.download = "lissajous.jpg";
}

document.getElementById('downloadLink').addEventListener('click', updateDownloadLink); // ダウンロードリンクのクリック時に高解像度画像生成処理を実行する

function updateAndDraw() {

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const R = parseFloat(RInput.value);
    const r = parseFloat(rInput.value);
    const D = parseFloat(DInput.value);
    const N = parseInt(NInput.value, 10);
    const a = parseFloat(aInput.value);
    const b = parseFloat(bInput.value);
    const M = parseInt(MInput.value, 10);
    const PointCount = parseInt(PointCountInput.value, 10);
    drawLissajousTrochoid(R, r, D, N, a, b, M, PointCount);

    ctx.restore();
}

// 初期描画
updateAndDraw();

// アニメーション関連
let animationTimerId = null; // setTimeoutのIDを保持する変数

let bValue = 1;
const bMax = 100;
const animationDelay = 100; // 0.5秒

function startAnimation() {
    // 初期値の設定
    bValue = 1;

    // アニメーションの実行
    function step() {
        if (bValue <= bMax) {
            bInput.value = bValue;
            aInput.value = bValue - 1; // aの値をb-1に設定

            updateAndDraw();

            bValue += 2;
            animationTimerId = setTimeout(step, animationDelay); // 次のステップをスケジュール
        }
    }

    step(); // 最初のステップを実行
}

function updateValueDisplay(elementId, value) {
    document.getElementById(elementId + "Display").innerText = value;
}

// document.getElementById('startAnimation').addEventListener('click', startAnimation);

// document.getElementById('stopAnimation').addEventListener('click', function() {
//     if (animationTimerId !== null) {
//         clearTimeout(animationTimerId);  // setTimeoutのキャンセル
//         animationTimerId = null;
//     }
// });

// 背景用のランダムな薄い色を返す関数
function generateRandomLightColor() {
    let color = '#';
    for (let i = 0; i < 3; i++) {
        // 192から255の範囲の整数を取得する
        const value = Math.floor(Math.random() * 64) + 192;
        const component = value.toString(16).toUpperCase().padStart(2, '0'); // 16進数に変換し、2桁になるように0でパディングする
        color += component;
    }
    return color;
}

// 線用のランダムな濃い色を返す関数
function generateRandomDarkColor() {
    let color = '#';
    for (let i = 0; i < 3; i++) {
        // 0から127の範囲の整数を取得する
        const value = Math.floor(Math.random() * 128);
        const component = value.toString(16).toUpperCase().padStart(2, '0'); // 16進数に変換し、2桁になるように0でパディングする
        color += component;
    }
    return color;
}

// 「おまかせ」ボタンのクリックイベントに結び付ける
document.getElementById('randomizeColors').addEventListener('click', function() {
    innerColorInput.value = generateRandomLightColor();
    outerColorInput.value = generateRandomLightColor();
    lineColorInput.value = generateRandomDarkColor();
    updateAndDraw(); // 描画を更新
});


// ボタンがクリックされたときの動作を定義
document.getElementById("a-equal-b").addEventListener("click", function() {
    const aValue = document.getElementById("aValue").value;
    document.getElementById("bValue").value = aValue;

    // 既存の関数を使用してディスプレイを更新
    updateValueDisplay('bValue', aValue);
    updateAndDraw();
});

document.getElementById("a-equal--b").addEventListener("click", function() {
    const aValue = document.getElementById("aValue").value;
    document.getElementById("bValue").value = -aValue;

    // 既存の関数を使用してディスプレイを更新
    updateValueDisplay('bValue', -aValue);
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
// 数字おまかせ
document.getElementById("randomize-parameter").addEventListener("click", function() {
    // Randomize parameters
    var R = Math.floor(Math.random() * 100) + 1;
    var r = Math.floor(Math.random() * 100) + 1;
    var D = Math.random() * 20 + 0.01;
    var N = Math.floor(Math.random() * 100) + 1;
    var a = Math.random() * 20 - 10;
    var x = Math.floor(Math.random() * 3) + 1;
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
