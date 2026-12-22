const vertex = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec4 color;
layout(location=2) in vec3 normal;
uniform vec3 origin, eye, rightV, upV, forwardV;
uniform vec4 rot;
uniform vec2 lens, shadowCenter;
uniform float shadowSize;
out vec4 tint;
out vec3 world;
out vec3 norm;
out float dist;
vec3 turn(vec3 a){
  vec3 b=vec3(a.x,rot.z*a.y-rot.w*a.z,rot.w*a.y+rot.z*a.z);
  return vec3(rot.x*b.x-rot.y*b.z,b.y,rot.y*b.x+rot.x*b.z);
}
void main(){
  world=origin+turn(p);
#ifdef SHADOW
  vec2 pos=world.xz-world.y*vec2(.83,1.22);
  gl_Position=vec4((pos-shadowCenter)*2./shadowSize,(80.-world.y)/64.-1.,1.);
#else
  norm=turn(normal);tint=color;
  vec3 v=world-eye;
  dist=dot(v,forwardV);
  gl_Position=vec4(dot(v,rightV)*lens.x,dot(v,upV)*lens.y,dist*1.00034-.140024,dist);
#ifdef LITE
  // In the low tier shade each vertex once, then interpolate instead of relighting every pixel.
  float sun=clamp(dot(norm,vec3(-.63,.81,-.78)),0.,1.);
  float face=.79+.095*norm.z-.025*norm.x+.05*norm.y;
  vec3 lit=color.rgb*(vec3(.85,.81,.85)*face+sun*vec3(.54,.40,.24))+vec3(.024,.016,.039);
  tint=vec4(mix(lit,color.rgb,color.a),color.a);
#endif
#endif
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec4 tint;
in vec3 world;
in vec3 norm;
in float dist;
uniform sampler2DShadow cityDepth, movingDepth;
uniform vec2 movingCenter;
uniform bool dynamicSun;
out vec4 outColor;
void main(){
  vec2 pos=world.xz-world.y*vec2(.83,1.22);
  float ref=(80.-world.y-.115)/128.;
  vec2 uv=(pos-vec2(75.,5.))/360.+.5;
  float day=1.;
  if(all(lessThan(abs(uv-.5),vec2(.499))))day=texture(cityDepth,vec3(uv,ref));
  vec2 mv=(pos-movingCenter)/48.+.5;
  if(dynamicSun&&all(lessThan(abs(mv-.5),vec2(.499))))day=min(day,texture(movingDepth,vec3(mv,ref+.00032)));
  float sun=clamp(dot(norm,vec3(-.63,.81,-.78)),0.,1.);
  float face=.79+.095*norm.z-.025*norm.x+.05*norm.y;
  vec3 cool=tint.rgb*vec3(.74,.76,.94)*face+vec3(.038,.028,.071);
  vec3 warm=tint.rgb*(vec3(.85,.81,.85)*face+sun*vec3(.54,.40,.24))+vec3(.024,.016,.039);
  vec3 col=mix(cool,warm,day);
  col=mix(col,tint.rgb,tint.a);
  float haze=smoothstep(9.,185.,dist)*.74+smoothstep(146.,320.,dist)*.19;
  vec3 fog=mix(vec3(1.,.676,.58),vec3(.978,.615,.695),smoothstep(0.,50.,world.y));
  outColor=vec4(mix(col,fog,haze*(1.-tint.a*.28)),1.);
}`;
const liteFragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec4 tint;
in vec3 world;
in float dist;
uniform sampler2DShadow cityDepth;
out vec4 outColor;
void main(){
  vec2 uv=(world.xz-world.y*vec2(.83,1.22)-vec2(75.,5.))/360.+.5;
  float shadow=1.-texture(cityDepth,vec3(uv,(79.885-world.y)/128.));
  vec3 col=tint.rgb*(1.-vec3(.31,.27,.11)*shadow*(1.-tint.a));
  outColor=vec4(mix(col,vec3(1.,.675,.63),smoothstep(12.,194.,dist)*.79*(1.-tint.a*.28)),1.);
}`;
const skyVS = `#version 300 es
out vec2 ndc;
void main(){
  ndc=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(ndc,1.,1.);
}`;
const skyFS = `#version 300 es
precision highp float;
uniform vec3 eye,rightV,upV,forwardV;
uniform vec2 lens;
uniform float time;
in vec2 ndc;
out vec4 outColor;
float hash(vec2 cell){vec3 s=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}
void main(){
  vec3 ray=normalize(forwardV+rightV*ndc.x/lens.x+upV*ndc.y/lens.y);
  vec3 sun=normalize(vec3(-.082,.219,-1.));
  float y=max(0.,ray.y);
  vec3 col=mix(vec3(1.,.73,.49),vec3(1.,.555,.56),smoothstep(0.,.205,y));
  col=mix(col,vec3(.47,.438,.825),smoothstep(.14,.425,y));
  col=mix(col,vec3(.14,.27,.60),smoothstep(.38,.85,y));
  float r=distance(sun,ray);
#ifdef LITE
  col+=vec3(.30,.24,.07)*max(0.,1.-r*2.65);
#else
  col+=vec3(.28,.21,.04)*exp(-r*4.3)+vec3(.33,.18,.09)*exp(-r*13.);
#endif
  if(r<.089){
    float stripe=step(.218,y)+step(.13,mod(y*54.,1.));
    col=mix(col,mix(vec3(1.,.81,.43),vec3(1.,1.,.829),smoothstep(.07,.2,y)),clamp(stripe,0.,1.));
  }
  if(ray.y<0.){
    float t=(eye.y+.64)/(-ray.y);
    vec2 sea=eye.xz+ray.xz*t;
    float row=floor(sea.y*2.5+sea.x*.54+time*.64);
#ifdef LITE
    float n=hash(vec2(floor(sea.x*.61+time*.39),row));
    float glint=max(0.,1.-abs(ray.x+.082*abs(ray.z))*4.5);
    col=mix(vec3(.038,.49,.602),vec3(.32,.775,.784),n*.74);
#else
    float n=hash(vec2(floor(sea.x*.61+sin(row+time*.51)*1.6),row));
    float glint=pow(max(0.,dot(normalize(ray.xz),normalize(sun.xz))),34.);
    col=mix(vec3(.038,.49,.602),vec3(.32,.775,.784),.63*n+.23*sin(row*.32));
#endif
    col=mix(col,vec3(.54,.45,.74),smoothstep(9.,100.,t)*.8);
    if(n>.92)col+=vec3(.26,.21,.17);
    col=mix(col,vec3(1.,.72,.4),glint*(.32+.68*step(.39,n)));
    col=mix(col,vec3(1.,.72,.585),smoothstep(65.,300.,t));
  }
  outColor=vec4(col,1.);
}`;
function program(gl, vs, fs) {
  const result = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(result, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(result);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(result));
  const out = { program: result };
  for (let i = 0; i < gl.getProgramParameter(result, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(result, i).name;
    out[name] = gl.getUniformLocation(result, name);
  }
  return out;
}
function depthMap(gl, size) {
  const depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
  for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error('Depth texture unavailable');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { depth, target, size };
}
export function inView(cam, x, y, z, r, far = 180) {
  const a = x - cam.eye.x,
    b = y - cam.eye.y,
    c = z - cam.eye.z;
  const dist = a * cam.dir.x + b * cam.dir.y + c * cam.dir.z;
  if (dist < -r || dist > far + r) return false;
  return (
    Math.abs(a * cam.right.x + c * cam.right.z) < dist / cam.fx + r * Math.hypot(1, 1 / cam.fx) &&
    Math.abs(a * cam.up.x + b * cam.up.y + c * cam.up.z) < dist / cam.fy + r * Math.hypot(1, 1 / cam.fy)
  );
}
export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) throw Error('Low Tide needs WebGL 2. Enable hardware acceleration or try another browser.');
    this.gl = gl;
    this.canvas = canvas;
    this.main = program(gl, vertex, fragment);
    this.shadow = program(
      gl,
      vertex.replace('#version 300 es', '#version 300 es\n#define SHADOW'),
      '#version 300 es\nprecision highp float;void main(){}',
    );
    this.sky = program(gl, skyVS, skyFS);
    const lite = (s) => s.replace('#version 300 es', '#version 300 es\n#define LITE');
    this.lite = program(gl, lite(vertex), liteFragment);
    this.liteSky = program(gl, skyVS, lite(skyFS));
    this.city = depthMap(gl, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 2048));
    this.moving = depthMap(gl, 512);
    this.indices = gl.createBuffer();
    this.capacity = 0;
    this.calls = 0;
  }
  upload(mesh, reuse) {
    const gl = this.gl,
      gpu = reuse || { vao: gl.createVertexArray(), vbo: gl.createBuffer() };
    gl.bindVertexArray(gpu.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      mesh.bytes.subarray(0, mesh.count * 20),
      reuse ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW,
    );
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indices);
    if (this.capacity < mesh.count) {
      this.capacity = Math.max(mesh.count * 2, 16384);
      const idx = new Uint32Array((this.capacity / 4) * 6);
      for (let v = 0, i = 0; v < this.capacity; v += 4) {
        idx[i++] = v;
        idx[i++] = v + 1;
        idx[i++] = v + 2;
        idx[i++] = v;
        idx[i++] = v + 2;
        idx[i++] = v + 3;
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    }
    if (!reuse) {
      for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12);
      gl.vertexAttribPointer(2, 3, gl.BYTE, true, 20, 16);
    }
    gpu.count = mesh.count * 1.5;
    gl.bindVertexArray(null);
    return gpu;
  }
  draw(program, items) {
    const gl = this.gl;
    for (const { mesh, x = 0, y = 0, z = 0, yaw = 0, pitch = 0 } of items) {
      gl.uniform3f(program.origin, x, y, z);
      gl.uniform4f(program.rot, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
      this.calls++;
    }
    gl.bindVertexArray(null);
  }
  shadows(map, items, x, z, size) {
    const gl = this.gl,
      prog = this.shadow;
    gl.bindFramebuffer(gl.FRAMEBUFFER, map.target);
    gl.viewport(0, 0, map.size, map.size);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog.program);
    gl.uniform2f(prog.shadowCenter, x, z);
    gl.uniform1f(prog.shadowSize, size);
    this.draw(prog, items);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bake(items) {
    this.shadows(this.city, items, 75, 5, 360);
  }
  frame(cam, time, staticItems, actors, effects, low) {
    const gl = this.gl;
    this.calls = 0;
    const x = Math.floor(cam.eye.x + cam.dir.x * 8),
      z = Math.floor(cam.eye.z + cam.dir.z * 8);
    if (!low)
      this.shadows(
        this.moving,
        actors.filter((a) => Math.abs(a.x - x) < 27 && Math.abs(a.z - z) < 27),
        x,
        z,
        48,
      );
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const use = (prog) => {
      gl.useProgram(prog.program);
      for (const [loc, v] of [
        [prog.eye, cam.eye],
        [prog.rightV, cam.right],
        [prog.upV, cam.up],
        [prog.forwardV, cam.dir],
      ])
        gl.uniform3f(loc, v.x, v.y, v.z);
      gl.uniform2f(prog.lens, cam.fx, cam.fy);
    };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    const shader = low ? this.lite : this.main,
      sky = low ? this.liteSky : this.sky;
    use(shader);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.city.depth);
    gl.uniform1i(shader.cityDepth, 0);
    if (!low) {
      gl.uniform2f(shader.movingCenter, x, z);
      gl.uniform1i(shader.dynamicSun, 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.moving.depth);
      gl.uniform1i(shader.movingDepth, 1);
    }
    this.draw(shader, actors);
    this.draw(shader, staticItems);
    gl.disable(gl.CULL_FACE);
    this.draw(shader, effects);
    // Sky at the far plane: early depth rejection skips all the hidden water and sky fragments.
    gl.depthFunc(gl.LEQUAL);
    use(sky);
    gl.uniform1f(sky.time, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LESS);
  }
}
