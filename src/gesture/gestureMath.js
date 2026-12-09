export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

export function normalizedPinch(landmarks) {
  if (!landmarks || landmarks.length < 9) return 1;
  const handScale = Math.max(distance(landmarks[0], landmarks[9]), 0.0001);
  return distance(landmarks[4], landmarks[8]) / handScale;
}

export function classifyGesture(cannedName, landmarks) {
  const pinch = normalizedPinch(landmarks);
  if (pinch < 0.34) return "pinch";
  const mapping = {
    Closed_Fist: "assemble",
    Open_Palm: "scatter",
    Victory: "next",
    Thumb_Up: "light",
  };
  return mapping[cannedName] ?? "tracking";
}

export function palmCenter(landmarks) {
  if (!landmarks || landmarks.length < 18) return { x: 0.5, y: 0.5 };
  const indices = [0, 5, 9, 13, 17];
  const total = indices.reduce((sum, index) => ({ x: sum.x + landmarks[index].x, y: sum.y + landmarks[index].y }), { x: 0, y: 0 });
  return { x: total.x / indices.length, y: total.y / indices.length };
}
