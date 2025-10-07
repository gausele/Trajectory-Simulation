// 1 unit = 1000 km in the grid.

//general constants
const G = 6.674e-11;
const dt = 50; // time step in seconds

//earth constants
const massEarth = 5.972e24;
const radEarth = 6.378; // in grid units

//asteroid constants
const radAst = 0.5;
const denAst = 2500;
let posAst = [100, 50, 0]; // in grid units
let velAst = [0, -1000, -500]; // m/s, tangential velocity for orbit

// Display initial position, velocity
document.getElementById("initPos").textContent = posAst.map(p => p.toFixed(2)).join(", ");
document.getElementById("initVel").textContent = velAst.map(p => p.toFixed(2)).join(", ");

//initial parameters
let t = 0;
const scaleFactor = 1e6; // 1 unit = 1e6 meters

//SCENEEEEEEE BOEE
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 30, 30);
camera.lookAt(0, 0, 0);

let simulationRunning = true;

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

//control the scene
const controls = new THREE.OrbitControls(camera, renderer.domElement);

// //add axis and gridlines 
// const axes = new THREE.AxesHelper(10);
// scene.add(axes);
// const grid = new THREE.GridHelper(20, 20);
// scene.add(grid);

//texture loader
const texLoader = new THREE.TextureLoader();
//Earth
const earthGeo = new THREE.SphereGeometry(radEarth, 64, 32);
const earthTex = texLoader.load('textures/earth_texture.jpg');
const earthMat = new THREE.MeshStandardMaterial({ map: earthTex });
const earth = new THREE.Mesh(earthGeo, earthMat);
scene.add(earth);

//light
scene.add(new THREE.AmbientLight(0x666666, 0.6));
const dir = new THREE.DirectionalLight(0xffffff, 0.6);
dir.position.set(50, 100, 50);
scene.add(dir);

//asteroid
const asteroidGeo = new THREE.SphereGeometry(radAst, 15, 7);
const asteroidMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
const asteroid = new THREE.Mesh(asteroidGeo, asteroidMat);
scene.add(asteroid);

// Trail setup
const trailPoints = [];
const trailMaterial = new THREE.LineBasicMaterial({ color: 0x4444ff });
const trailGeometry = new THREE.BufferGeometry();
const trailLine = new THREE.Line(trailGeometry, trailMaterial);
scene.add(trailLine);

function updateTrail(newPos) {
    trailPoints.push(new THREE.Vector3(...newPos));
    if (trailPoints.length > 1000) trailPoints.shift();

    trailGeometry.setFromPoints(trailPoints);
}

//BAM
// const bamTex = texLoader.load('textures/bam.png');
// const bamMaterial = new THREE.SpriteMaterial({ map: bamTex, transparent: true });
// const bamSprite = new THREE.Sprite(bamMaterial);

// bamSprite.visible = false;
// bamSprite.scale.set(2, 2, 1);
// scene.add(bamSprite);



function createStars(numStars = 10000) {
    const starGeometry = new THREE.BufferGeometry();
    const starVertices = [];

    for (let i = 0; i < numStars; i++) {
        const x = (Math.random() - 0.5) * 2000; // spread in X
        const y = (Math.random() - 0.5) * 2000; // spread in Y
        const z = (Math.random() - 0.5) * 2000; // spread in Z
        starVertices.push(x, y, z);
    }

    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));

    const starMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1,
    });

    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);
}

//function to compute acceleration due to Earth's gravity (returns m/s^2)
function acceleration(pos) {
    const posMeters = pos.map(p => p * scaleFactor); // convert to meters
    const r = Math.sqrt(posMeters[0] ** 2 + posMeters[1] ** 2 + posMeters[2] ** 2);
    const factor = -G * massEarth / (r ** 3);
    return posMeters.map(x => factor * x); // acceleration in m/s^2
}


//RK4 integration
function rk4(pos, vel) {
    const a1 = acceleration(pos);
    const k1_r = vel.map(v => v * dt);
    const k1_v = a1.map(a => a * dt);

    const a2 = acceleration(pos.map((p, i) => p + 0.5 * k1_r[i] / scaleFactor));
    const k2_r = vel.map((v, i) => (v + 0.5 * k1_v[i]) * dt);
    const k2_v = a2.map(a => a * dt);

    const a3 = acceleration(pos.map((p, i) => p + 0.5 * k2_r[i] / scaleFactor));
    const k3_r = vel.map((v, i) => (v + 0.5 * k2_v[i]) * dt);
    const k3_v = a3.map(a => a * dt);

    const a4 = acceleration(pos.map((p, i) => p + k3_r[i] / scaleFactor));
    const k4_r = vel.map((v, i) => (v + k3_v[i]) * dt);
    const k4_v = a4.map(a => a * dt);

    const newPos = pos.map((p, i) => p + (k1_r[i] + 2 * k2_r[i] + 2 * k3_r[i] + k4_r[i]) / (6 * scaleFactor));
    const newVel = vel.map((v, i) => v + (k1_v[i] + 2 * k2_v[i] + 2 * k3_v[i] + k4_v[i]) / 6);

    return [newPos, newVel];
}

function bam() {
    alert("Collided!");
}


createStars();

function animate() {
    requestAnimationFrame(animate);

    if (simulationRunning) {
        // update asteroid with RK4
        [posAst, velAst] = rk4(posAst, velAst);
        asteroid.position.set(...posAst);
        updateTrail(posAst);

        // check for collision
        const dist = Math.sqrt(posAst[0] ** 2 + posAst[1] ** 2 + posAst[2] ** 2);
        if (dist < radEarth + radAst) {

            document.getElementById("impactTime").textContent = (t / 3600).toFixed(2);

            // Normalize to Earth's surface
            const norm = radEarth / dist;
            const impactPoint = posAst.map(p => p * norm);

            // Convert to lat/lon
            const lat = Math.asin(impactPoint[2] / radEarth) * 180 / Math.PI;
            const lon = Math.atan2(impactPoint[1], impactPoint[0]) * 180 / Math.PI;
            document.getElementById("impactLoc").textContent = `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;

            // make asteroid disappear
            asteroid.visible = false;
            simulationRunning = false;

            // bamSprite.position.set(...posAst); // where asteroid hit
            // bamSprite.visible = true;

            // setTimeout(() => {
            //     bamSprite.visible = false;
            // }, 1000);
        } else {
            // advance time
            t += dt;
        }
    }
    controls.update();
    renderer.render(scene, camera);
}


animate();