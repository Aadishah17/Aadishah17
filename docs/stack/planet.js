// The visible hemisphere and the inclined dust disk are intersected analytically.
// Drawing only the area around the planet keeps the fill cost independent of the page.
const vertex = `
attribute vec2 corner;
varying vec2 view;
void main() {
  gl_Position = vec4(corner, 0., 1.);
  view = corner * 2.55;
}`;

const fragment = `
precision highp float;
varying vec2 view;
uniform float spin, incline, pixel;
uniform sampler2D grain;

mat2 rotate(float angle) {
  float s = sin(angle), c = cos(angle);
  return mat2(c, s, -s, c);
}

// Adjacent blue/green noise channels represent adjacent slices of a 3D lattice.
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 t = fract(p);
  t = t * t * (3. - 2. * t);
  vec2 u = (i.xy + vec2(37., 17.) * i.z + t.xy + .5) / 256.;
  vec2 n = texture2D(grain, u).gb;
  return mix(n.x, n.y, t.z);
}
float clouds(vec3 p) {
  float n = 0.;
  float f = .5;
  for (int i = 0; i < 5; i++) {
    n += f * noise3(p);
    p = p * 2.07 + vec3(3.7, -5.1, 1.9);
    f *= .5;
  }
  return n;
}
float band(float r, float a, float b, float edge) {
  return smoothstep(a - edge, a + edge, r) * (1. - smoothstep(b - edge, b + edge, r));
}
float dust(float r) {
  return .16 * band(r, 1.20, 1.55, .05) + .70 * band(r, 1.56, 1.91, .012)
       + .48 * band(r, 1.96, 2.22, .01) + .16 * band(r, 2.27, 2.39, .008);
}
void main() {
  vec2 p = rotate(-.225) * view;
  float d = length(p);
  float a = incline;
  float c = sqrt(1. - a * a);
  vec3 axis = vec3(0., c, a);
  vec3 light = normalize(vec3(-.88, .70, .38));
  float lit = clamp(.50 + .5 * dot(p / max(d, .001), light.xy), 0., 1.);
  float haze = exp(-5. * abs(d - 1.)) * (.18 + .65 * lit);
  float halo = exp(-27. * abs(d - 1.)) * (.2 + lit);
  vec3 blue = vec3(.11, .43, 1.);
  vec3 ice = vec3(.56, .87, 1.);
  vec3 warm = vec3(1., .68, .29);
  vec3 rgb = blue * haze + ice * halo * .52;
  float alpha = min(1., haze + halo);

  float cover = 1. - smoothstep(1. - pixel, 1. + pixel, d);
  if (cover > 0.) {
    vec3 normal = normalize(vec3(p, sqrt(max(0., 1. - d * d))));
    // Rotate the sphere beneath a fixed light and ring shadow.
    vec3 q = vec3(normal.x, dot(normal, axis), normal.z * c - normal.y * a);
    q.xz = rotate(spin) * q.xz;
    float eddy = clouds(q * 3.6 + vec3(2., 5., 1.));
    float detail = clouds(q * 14. + eddy * 3.5);
    float lat = q.y + .12 * eddy + .026 * detail;
    float weather = clouds(vec3(q.xz * 2. + eddy, lat * 22.));
    float swirls = clouds(vec3(q.zx * 11., lat * 125.) + weather * 3.);
    float strata = .52 * weather + .28 * swirls + .20 * detail;
    vec3 albedo = mix(vec3(.018, .078, .28), vec3(.055, .37, .83), smoothstep(.22, .54, strata));
    albedo = mix(albedo, vec3(.52, .86, 1.), smoothstep(.51, .70, strata));
    float streak = 1. - smoothstep(.005, .023, abs(lat - .285 + .07 * weather));
    albedo = mix(albedo, vec3(.96, .79, .54), streak * .74);
    float diffuse = dot(normal, light);
    float daylight = smoothstep(-.2, .6, diffuse);
    float distanceToPlane = -dot(normal, axis) / dot(light, axis);
    float shadow = step(0., distanceToPlane) * dust(length(normal + light * distanceToPlane));
    float sunlight = pow(max(0., diffuse), .68) * (1. - shadow * .84);
    float rim = pow(1. - normal.z, 2.6);
    vec3 globe = vec3(.004, .018, .068) + albedo * (.038 + 1.52 * sunlight);
    globe += blue * (daylight * .12 + rim * (.32 + daylight));
    globe += ice * pow(rim, 2.) * (.22 + daylight * .98);
    globe += warm * pow(max(0., dot(normal, normalize(vec3(-.92, .64, .02)))), 22.) * .88;
    rgb = mix(rgb, globe, cover);
    alpha = mix(alpha, 1., cover);
  }

  // The back of the disk disappears behind the planet. Its night side is shadowed.
  vec3 ring = vec3(p, -p.y * c / a);
  float r = length(ring);
  if (r > 1.15 && r < 2.43 && (ring.z > 0. || d >= 1.)) {
    float shade = 1. - step(0., -dot(ring, light)) *
      (1. - smoothstep(.93, 1.08, length(cross(ring, light))));
    float grain1 = noise3(vec3(r * 76., 3., 2.));
    float grain2 = noise3(vec3(r * 219., 7., 1.));
    float brightness = .50 + .29 * grain1 + .21 * grain2;
    float accent = band(r, 1.565, 1.61, .007) + band(r, 2.18, 2.205, .006);
    float density = min(1., dust(r) * brightness + .41 * accent);
    vec3 tint = mix(vec3(.28, .58, 1.), vec3(.76, .89, 1.), brightness * .7);
    tint = mix(tint, vec3(1., .76, .46), max(accent, smoothstep(1.78, 2.2, r) * .72));
    vec3 rings = tint * (.15 + shade * (1.16 - ring.x * .11));
    rgb = mix(rgb, rings, density);
    alpha = mix(alpha, 1., density);
  }
  gl_FragColor = vec4(min(rgb, vec3(alpha)), alpha);
}`;

function compile(gl, type, code) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, code);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

function noiseTexture(gl) {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 47;
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i + 1] = seed >>> 24;
  }
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const next = ((y + 17) % 256) * 256 + (x + 37) % 256;
      data[(y * 256 + x) * 4 + 2] = data[next * 4 + 1];
    }
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
}

export function createPlanet(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  noiseTexture(gl);
  const corner = gl.getAttribLocation(program, "corner");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(corner);
  const spin = gl.getUniformLocation(program, "spin");
  const incline = gl.getUniformLocation(program, "incline");
  const pixel = gl.getUniformLocation(program, "pixel");
  return (angle, tilt) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(spin, angle);
    gl.uniform1f(incline, tilt);
    gl.uniform1f(pixel, 3.8 / canvas.width);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
