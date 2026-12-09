import * as THREE from "three";

// Build one model of each keepsake; clones share geometry and materials.
export function makeOrnaments() {
  const enamel = color => new THREE.MeshStandardMaterial({ color, roughness: .29, metalness: .19 });
  const silver = enamel(0xe8edf6), berry = enamel(0xb74259), jade = enamel(0x398a82);
  const mesh = (geometry, material) => new THREE.Mesh(geometry, material);
  const loop = new THREE.TorusGeometry(.027, .005, 6, 18);

  const bauble = new THREE.Group();
  const globe = mesh(new THREE.SphereGeometry(.101, 18, 12), berry);
  const cap = mesh(new THREE.CylinderGeometry(.032, .035, .035, 12), silver);
  cap.position.y = .101;
  const hook = mesh(loop, silver);
  hook.position.y = .14;
  bauble.add(globe, cap, hook);

  const candy = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.055, -.15, 0), new THREE.Vector3(-.055, .06, 0),
    new THREE.Vector3(-.04, .13, 0), new THREE.Vector3(.025, .14, 0),
    new THREE.Vector3(.065, .085, 0),
  ]);
  const tube = new THREE.TubeGeometry(curve, 48, .025, 10, false);
  const uv = tube.attributes.uv;
  const stripes = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i++) {
    const color = (uv.getX(i) * 6 + uv.getY(i)) % 1 < .36 ? berry.color : silver.color;
    color.toArray(stripes, i * 3);
  }
  tube.setAttribute("color", new THREE.BufferAttribute(stripes, 3));
  candy.add(mesh(tube, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 })));

  const present = new THREE.Group();
  present.add(mesh(new THREE.BoxGeometry(.18, .155, .16), jade));
  present.add(mesh(new THREE.BoxGeometry(.031, .159, .165), silver));
  present.add(mesh(new THREE.BoxGeometry(.183, .159, .03), silver));
  for (const side of [-1, 1]) {
    const bow = mesh(loop, silver);
    bow.position.set(side * .022, .097, 0);
    bow.scale.set(1.2, .63, 1);
    bow.rotation.z = side * .45;
    present.add(bow);
  }

  return Array.from({ length: 24 }, (_, i) => {
    const height = .10 + i / 29;
    const angle = i * 2.39996;
    const radius = 2.26 * (1 - height) ** .78;
    const kind = ["bauble", "candy", "present"][i % 3];
    const model = [bauble, candy, present][i % 3].clone();
    const home = new THREE.Vector3(Math.sin(angle) * radius, -2.65 + height * 5.45, Math.cos(angle) * radius);
    const away = home.clone();
    model.position.copy(home);
    model.rotation.set(.10, angle, .13 * Math.sin(angle));
    return { model, kind, home, away, height, angle };
  });
}
