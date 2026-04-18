import { useEffect, useRef } from 'react';

export default function ThreeBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl');
    if (!gl) return;

    let animId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);

    const vsSource = `
      attribute vec2 a_pos;
      attribute vec3 a_col;
      attribute float a_size;
      varying vec3 v_col;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
        gl_PointSize = a_size;
        v_col = a_col;
      }
    `;
    const fsSource = `
      precision mediump float;
      varying vec3 v_col;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(v_col, 0.6 * (1.0 - d * 1.8));
      }
    `;

    function compileShader(type: number, src: string) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      return s;
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const count = 1200;
    const positions = new Float32Array(count * 2);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const velocities = new Float32Array(count * 2);

    const palette = [
      [0.42, 0.39, 1.0],
      [0.0, 0.9, 1.0],
      [1.0, 0.42, 0.62],
      [0.48, 0.45, 1.0],
      [0.0, 0.74, 0.83],
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 2] = (Math.random() - 0.5) * 2;
      positions[i * 2 + 1] = (Math.random() - 0.5) * 2;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2];
      sizes[i] = Math.random() * 2.5 + 0.8;
      velocities[i * 2] = (Math.random() - 0.5) * 0.0003;
      velocities[i * 2 + 1] = (Math.random() - 0.5) * 0.0003;
    }

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const colBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    const colLoc = gl.getAttribLocation(prog, 'a_col');
    gl.enableVertexAttribArray(colLoc);
    gl.vertexAttribPointer(colLoc, 3, gl.FLOAT, false, 0, 0);

    const sizeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.STATIC_DRAW);
    const sizeLoc = gl.getAttribLocation(prog, 'a_size');
    gl.enableVertexAttribArray(sizeLoc);
    gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    function animate() {
      animId = requestAnimationFrame(animate);
      for (let i = 0; i < count; i++) {
        positions[i * 2] += velocities[i * 2];
        positions[i * 2 + 1] += velocities[i * 2 + 1];
        if (positions[i * 2] > 1 || positions[i * 2] < -1) velocities[i * 2] *= -1;
        if (positions[i * 2 + 1] > 1 || positions[i * 2 + 1] < -1) velocities[i * 2 + 1] *= -1;
      }
      gl!.bindBuffer(gl!.ARRAY_BUFFER, posBuf);
      gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, positions);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, posLoc as unknown as WebGLBuffer);

      gl!.bindBuffer(gl!.ARRAY_BUFFER, posBuf);
      gl!.vertexAttribPointer(posLoc, 2, gl!.FLOAT, false, 0, 0);

      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawArrays(gl!.POINTS, 0, count);
    }
    animate();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      gl!.viewport(0, 0, width, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
