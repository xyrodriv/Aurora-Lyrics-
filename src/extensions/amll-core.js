// @applemusic-like-lyrics/core 0.7.2 (AGPL-3.0-only). See amll-core.LICENSE.txt.
// node_modules/gl-matrix/dist/esm/common.js
var EPSILON = 1e-6;
var DEG_TO_RAD = Math.PI / 180;
var RAD_TO_DEG = 180 / Math.PI;

// node_modules/gl-matrix/dist/esm/mat4.js
var IDENTITY_4X4 = new Float32Array([
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  1
]);
var Mat4 = class _Mat4 extends Float32Array {
  /**
   * The number of bytes in a {@link Mat4}.
   */
  static BYTE_LENGTH = 16 * Float32Array.BYTES_PER_ELEMENT;
  /**
   * Create a {@link Mat4}.
   */
  constructor(...values) {
    switch (values.length) {
      case 16:
        super(values);
        break;
      case 2:
        super(values[0], values[1], 16);
        break;
      case 1:
        const v = values[0];
        if (typeof v === "number") {
          super([
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v,
            v
          ]);
        } else {
          super(v, 0, 16);
        }
        break;
      default:
        super(IDENTITY_4X4);
        break;
    }
  }
  //============
  // Attributes
  //============
  /**
   * A string representation of `this`
   * Equivalent to `Mat4.str(this);`
   */
  get str() {
    return _Mat4.str(this);
  }
  //===================
  // Instance methods
  //===================
  /**
   * Copy the values from another {@link Mat4} into `this`.
   *
   * @param a the source vector
   * @returns `this`
   */
  copy(a) {
    this.set(a);
    return this;
  }
  /**
   * Set `this` to the identity matrix
   * Equivalent to Mat4.identity(this)
   *
   * @returns `this`
   */
  identity() {
    this.set(IDENTITY_4X4);
    return this;
  }
  /**
   * Multiplies this {@link Mat4} against another one
   * Equivalent to `Mat4.multiply(this, this, b);`
   *
   * @param out - The receiving Matrix
   * @param a - The first operand
   * @param b - The second operand
   * @returns `this`
   */
  multiply(b) {
    return _Mat4.multiply(this, this, b);
  }
  /**
   * Alias for {@link Mat4.multiply}
   */
  mul(b) {
    return this;
  }
  /**
   * Transpose this {@link Mat4}
   * Equivalent to `Mat4.transpose(this, this);`
   *
   * @returns `this`
   */
  transpose() {
    return _Mat4.transpose(this, this);
  }
  /**
   * Inverts this {@link Mat4}
   * Equivalent to `Mat4.invert(this, this);`
   *
   * @returns `this`
   */
  invert() {
    return _Mat4.invert(this, this);
  }
  /**
   * Translate this {@link Mat4} by the given vector
   * Equivalent to `Mat4.translate(this, this, v);`
   *
   * @param v - The {@link Vec3} to translate by
   * @returns `this`
   */
  translate(v) {
    return _Mat4.translate(this, this, v);
  }
  /**
   * Rotates this {@link Mat4} by the given angle around the given axis
   * Equivalent to `Mat4.rotate(this, this, rad, axis);`
   *
   * @param rad - the angle to rotate the matrix by
   * @param axis - the axis to rotate around
   * @returns `out`
   */
  rotate(rad, axis) {
    return _Mat4.rotate(this, this, rad, axis);
  }
  /**
   * Scales this {@link Mat4} by the dimensions in the given vec3 not using vectorization
   * Equivalent to `Mat4.scale(this, this, v);`
   *
   * @param v - The {@link Vec3} to scale the matrix by
   * @returns `this`
   */
  scale(v) {
    return _Mat4.scale(this, this, v);
  }
  /**
   * Rotates this {@link Mat4} by the given angle around the X axis
   * Equivalent to `Mat4.rotateX(this, this, rad);`
   *
   * @param rad - the angle to rotate the matrix by
   * @returns `this`
   */
  rotateX(rad) {
    return _Mat4.rotateX(this, this, rad);
  }
  /**
   * Rotates this {@link Mat4} by the given angle around the Y axis
   * Equivalent to `Mat4.rotateY(this, this, rad);`
   *
   * @param rad - the angle to rotate the matrix by
   * @returns `this`
   */
  rotateY(rad) {
    return _Mat4.rotateY(this, this, rad);
  }
  /**
   * Rotates this {@link Mat4} by the given angle around the Z axis
   * Equivalent to `Mat4.rotateZ(this, this, rad);`
   *
   * @param rad - the angle to rotate the matrix by
   * @returns `this`
   */
  rotateZ(rad) {
    return _Mat4.rotateZ(this, this, rad);
  }
  /**
   * Generates a perspective projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [-1, 1],
   * which matches WebGL/OpenGL's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * Equivalent to `Mat4.perspectiveNO(this, fovy, aspect, near, far);`
   *
   * @param fovy - Vertical field of view in radians
   * @param aspect - Aspect ratio. typically viewport width/height
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum, can be null or Infinity
   * @returns `this`
   */
  perspectiveNO(fovy, aspect, near, far) {
    return _Mat4.perspectiveNO(this, fovy, aspect, near, far);
  }
  /**
   * Generates a perspective projection matrix suitable for WebGPU with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [0, 1],
   * which matches WebGPU/Vulkan/DirectX/Metal's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * Equivalent to `Mat4.perspectiveZO(this, fovy, aspect, near, far);`
   *
   * @param fovy - Vertical field of view in radians
   * @param aspect - Aspect ratio. typically viewport width/height
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum, can be null or Infinity
   * @returns `this`
   */
  perspectiveZO(fovy, aspect, near, far) {
    return _Mat4.perspectiveZO(this, fovy, aspect, near, far);
  }
  /**
   * Generates a orthogonal projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [-1, 1],
   * which matches WebGL/OpenGL's clip volume.
   * Equivalent to `Mat4.orthoNO(this, left, right, bottom, top, near, far);`
   *
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum
   * @returns `this`
   */
  orthoNO(left, right, bottom, top, near, far) {
    return _Mat4.orthoNO(this, left, right, bottom, top, near, far);
  }
  /**
   * Generates a orthogonal projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [0, 1],
   * which matches WebGPU/Vulkan/DirectX/Metal's clip volume.
   * Equivalent to `Mat4.orthoZO(this, left, right, bottom, top, near, far);`
   *
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum
   * @returns `this`
   */
  orthoZO(left, right, bottom, top, near, far) {
    return _Mat4.orthoZO(this, left, right, bottom, top, near, far);
  }
  //================
  // Static methods
  //================
  /**
   * Creates a new, identity {@link Mat4}
   * @category Static
   *
   * @returns A new {@link Mat4}
   */
  static create() {
    return new _Mat4();
  }
  /**
   * Creates a new {@link Mat4} initialized with values from an existing matrix
   * @category Static
   *
   * @param a - Matrix to clone
   * @returns A new {@link Mat4}
   */
  static clone(a) {
    return new _Mat4(a);
  }
  /**
   * Copy the values from one {@link Mat4} to another
   * @category Static
   *
   * @param out - The receiving Matrix
   * @param a - Matrix to copy
   * @returns `out`
   */
  static copy(out, a) {
    out[0] = a[0];
    out[1] = a[1];
    out[2] = a[2];
    out[3] = a[3];
    out[4] = a[4];
    out[5] = a[5];
    out[6] = a[6];
    out[7] = a[7];
    out[8] = a[8];
    out[9] = a[9];
    out[10] = a[10];
    out[11] = a[11];
    out[12] = a[12];
    out[13] = a[13];
    out[14] = a[14];
    out[15] = a[15];
    return out;
  }
  /**
   * Create a new mat4 with the given values
   * @category Static
   *
   * @param values - Matrix components
   * @returns A new {@link Mat4}
   */
  static fromValues(...values) {
    return new _Mat4(...values);
  }
  /**
   * Set the components of a mat4 to the given values
   * @category Static
   *
   * @param out - The receiving matrix
   * @param values - Matrix components
   * @returns `out`
   */
  static set(out, ...values) {
    out[0] = values[0];
    out[1] = values[1];
    out[2] = values[2];
    out[3] = values[3];
    out[4] = values[4];
    out[5] = values[5];
    out[6] = values[6];
    out[7] = values[7];
    out[8] = values[8];
    out[9] = values[9];
    out[10] = values[10];
    out[11] = values[11];
    out[12] = values[12];
    out[13] = values[13];
    out[14] = values[14];
    out[15] = values[15];
    return out;
  }
  /**
   * Set a {@link Mat4} to the identity matrix
   * @category Static
   *
   * @param out - The receiving Matrix
   * @returns `out`
   */
  static identity(out) {
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = 1;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = 1;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Transpose the values of a {@link Mat4}
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the source matrix
   * @returns `out`
   */
  static transpose(out, a) {
    if (out === a) {
      const a01 = a[1], a02 = a[2], a03 = a[3];
      const a12 = a[6], a13 = a[7];
      const a23 = a[11];
      out[1] = a[4];
      out[2] = a[8];
      out[3] = a[12];
      out[4] = a01;
      out[6] = a[9];
      out[7] = a[13];
      out[8] = a02;
      out[9] = a12;
      out[11] = a[14];
      out[12] = a03;
      out[13] = a13;
      out[14] = a23;
    } else {
      out[0] = a[0];
      out[1] = a[4];
      out[2] = a[8];
      out[3] = a[12];
      out[4] = a[1];
      out[5] = a[5];
      out[6] = a[9];
      out[7] = a[13];
      out[8] = a[2];
      out[9] = a[6];
      out[10] = a[10];
      out[11] = a[14];
      out[12] = a[3];
      out[13] = a[7];
      out[14] = a[11];
      out[15] = a[15];
    }
    return out;
  }
  /**
   * Inverts a {@link Mat4}
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the source matrix
   * @returns `out` or `null` if the matrix is not invertable
   */
  static invert(out, a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) {
      return null;
    }
    det = 1 / det;
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }
  /**
   * Calculates the adjugate of a {@link Mat4}
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the source matrix
   * @returns `out`
   */
  static adjoint(out, a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    out[0] = a11 * b11 - a12 * b10 + a13 * b09;
    out[1] = a02 * b10 - a01 * b11 - a03 * b09;
    out[2] = a31 * b05 - a32 * b04 + a33 * b03;
    out[3] = a22 * b04 - a21 * b05 - a23 * b03;
    out[4] = a12 * b08 - a10 * b11 - a13 * b07;
    out[5] = a00 * b11 - a02 * b08 + a03 * b07;
    out[6] = a32 * b02 - a30 * b05 - a33 * b01;
    out[7] = a20 * b05 - a22 * b02 + a23 * b01;
    out[8] = a10 * b10 - a11 * b08 + a13 * b06;
    out[9] = a01 * b08 - a00 * b10 - a03 * b06;
    out[10] = a30 * b04 - a31 * b02 + a33 * b00;
    out[11] = a21 * b02 - a20 * b04 - a23 * b00;
    out[12] = a11 * b07 - a10 * b09 - a12 * b06;
    out[13] = a00 * b09 - a01 * b07 + a02 * b06;
    out[14] = a31 * b01 - a30 * b03 - a32 * b00;
    out[15] = a20 * b03 - a21 * b01 + a22 * b00;
    return out;
  }
  /**
   * Calculates the determinant of a {@link Mat4}
   * @category Static
   *
   * @param a - the source matrix
   * @returns determinant of a
   */
  static determinant(a) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b0 = a00 * a11 - a01 * a10;
    const b1 = a00 * a12 - a02 * a10;
    const b2 = a01 * a12 - a02 * a11;
    const b3 = a20 * a31 - a21 * a30;
    const b4 = a20 * a32 - a22 * a30;
    const b5 = a21 * a32 - a22 * a31;
    const b6 = a00 * b5 - a01 * b4 + a02 * b3;
    const b7 = a10 * b5 - a11 * b4 + a12 * b3;
    const b8 = a20 * b2 - a21 * b1 + a22 * b0;
    const b9 = a30 * b2 - a31 * b1 + a32 * b0;
    return a13 * b6 - a03 * b7 + a33 * b8 - a23 * b9;
  }
  /**
   * Multiplies two {@link Mat4}s
   * @category Static
   *
   * @param out - The receiving Matrix
   * @param a - The first operand
   * @param b - The second operand
   * @returns `out`
   */
  static multiply(out, a, b) {
    const a00 = a[0];
    const a01 = a[1];
    const a02 = a[2];
    const a03 = a[3];
    const a10 = a[4];
    const a11 = a[5];
    const a12 = a[6];
    const a13 = a[7];
    const a20 = a[8];
    const a21 = a[9];
    const a22 = a[10];
    const a23 = a[11];
    const a30 = a[12];
    const a31 = a[13];
    const a32 = a[14];
    const a33 = a[15];
    let b0 = b[0];
    let b1 = b[1];
    let b2 = b[2];
    let b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[4];
    b1 = b[5];
    b2 = b[6];
    b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[8];
    b1 = b[9];
    b2 = b[10];
    b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    b0 = b[12];
    b1 = b[13];
    b2 = b[14];
    b3 = b[15];
    out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  }
  /**
   * Alias for {@link Mat4.multiply}
   * @category Static
   */
  static mul(out, a, b) {
    return out;
  }
  /**
   * Translate a {@link Mat4} by the given vector
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to translate
   * @param v - vector to translate by
   * @returns `out`
   */
  static translate(out, a, v) {
    const x = v[0];
    const y = v[1];
    const z = v[2];
    if (a === out) {
      out[12] = a[0] * x + a[4] * y + a[8] * z + a[12];
      out[13] = a[1] * x + a[5] * y + a[9] * z + a[13];
      out[14] = a[2] * x + a[6] * y + a[10] * z + a[14];
      out[15] = a[3] * x + a[7] * y + a[11] * z + a[15];
    } else {
      const a00 = a[0];
      const a01 = a[1];
      const a02 = a[2];
      const a03 = a[3];
      const a10 = a[4];
      const a11 = a[5];
      const a12 = a[6];
      const a13 = a[7];
      const a20 = a[8];
      const a21 = a[9];
      const a22 = a[10];
      const a23 = a[11];
      out[0] = a00;
      out[1] = a01;
      out[2] = a02;
      out[3] = a03;
      out[4] = a10;
      out[5] = a11;
      out[6] = a12;
      out[7] = a13;
      out[8] = a20;
      out[9] = a21;
      out[10] = a22;
      out[11] = a23;
      out[12] = a00 * x + a10 * y + a20 * z + a[12];
      out[13] = a01 * x + a11 * y + a21 * z + a[13];
      out[14] = a02 * x + a12 * y + a22 * z + a[14];
      out[15] = a03 * x + a13 * y + a23 * z + a[15];
    }
    return out;
  }
  /**
   * Scales the {@link Mat4} by the dimensions in the given {@link Vec3} not using vectorization
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to scale
   * @param v - the {@link Vec3} to scale the matrix by
   * @returns `out`
   **/
  static scale(out, a, v) {
    const x = v[0];
    const y = v[1];
    const z = v[2];
    out[0] = a[0] * x;
    out[1] = a[1] * x;
    out[2] = a[2] * x;
    out[3] = a[3] * x;
    out[4] = a[4] * y;
    out[5] = a[5] * y;
    out[6] = a[6] * y;
    out[7] = a[7] * y;
    out[8] = a[8] * z;
    out[9] = a[9] * z;
    out[10] = a[10] * z;
    out[11] = a[11] * z;
    out[12] = a[12];
    out[13] = a[13];
    out[14] = a[14];
    out[15] = a[15];
    return out;
  }
  /**
   * Rotates a {@link Mat4} by the given angle around the given axis
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to rotate
   * @param rad - the angle to rotate the matrix by
   * @param axis - the axis to rotate around
   * @returns `out` or `null` if axis has a length of 0
   */
  static rotate(out, a, rad, axis) {
    let x = axis[0];
    let y = axis[1];
    let z = axis[2];
    let len = Math.sqrt(x * x + y * y + z * z);
    if (len < EPSILON) {
      return null;
    }
    len = 1 / len;
    x *= len;
    y *= len;
    z *= len;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const t = 1 - c;
    const a00 = a[0];
    const a01 = a[1];
    const a02 = a[2];
    const a03 = a[3];
    const a10 = a[4];
    const a11 = a[5];
    const a12 = a[6];
    const a13 = a[7];
    const a20 = a[8];
    const a21 = a[9];
    const a22 = a[10];
    const a23 = a[11];
    const b00 = x * x * t + c;
    const b01 = y * x * t + z * s;
    const b02 = z * x * t - y * s;
    const b10 = x * y * t - z * s;
    const b11 = y * y * t + c;
    const b12 = z * y * t + x * s;
    const b20 = x * z * t + y * s;
    const b21 = y * z * t - x * s;
    const b22 = z * z * t + c;
    out[0] = a00 * b00 + a10 * b01 + a20 * b02;
    out[1] = a01 * b00 + a11 * b01 + a21 * b02;
    out[2] = a02 * b00 + a12 * b01 + a22 * b02;
    out[3] = a03 * b00 + a13 * b01 + a23 * b02;
    out[4] = a00 * b10 + a10 * b11 + a20 * b12;
    out[5] = a01 * b10 + a11 * b11 + a21 * b12;
    out[6] = a02 * b10 + a12 * b11 + a22 * b12;
    out[7] = a03 * b10 + a13 * b11 + a23 * b12;
    out[8] = a00 * b20 + a10 * b21 + a20 * b22;
    out[9] = a01 * b20 + a11 * b21 + a21 * b22;
    out[10] = a02 * b20 + a12 * b21 + a22 * b22;
    out[11] = a03 * b20 + a13 * b21 + a23 * b22;
    if (a !== out) {
      out[12] = a[12];
      out[13] = a[13];
      out[14] = a[14];
      out[15] = a[15];
    }
    return out;
  }
  /**
   * Rotates a matrix by the given angle around the X axis
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to rotate
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static rotateX(out, a, rad) {
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    let a10 = a[4];
    let a11 = a[5];
    let a12 = a[6];
    let a13 = a[7];
    let a20 = a[8];
    let a21 = a[9];
    let a22 = a[10];
    let a23 = a[11];
    if (a !== out) {
      out[0] = a[0];
      out[1] = a[1];
      out[2] = a[2];
      out[3] = a[3];
      out[12] = a[12];
      out[13] = a[13];
      out[14] = a[14];
      out[15] = a[15];
    }
    out[4] = a10 * c + a20 * s;
    out[5] = a11 * c + a21 * s;
    out[6] = a12 * c + a22 * s;
    out[7] = a13 * c + a23 * s;
    out[8] = a20 * c - a10 * s;
    out[9] = a21 * c - a11 * s;
    out[10] = a22 * c - a12 * s;
    out[11] = a23 * c - a13 * s;
    return out;
  }
  /**
   * Rotates a matrix by the given angle around the Y axis
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to rotate
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static rotateY(out, a, rad) {
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    let a00 = a[0];
    let a01 = a[1];
    let a02 = a[2];
    let a03 = a[3];
    let a20 = a[8];
    let a21 = a[9];
    let a22 = a[10];
    let a23 = a[11];
    if (a !== out) {
      out[4] = a[4];
      out[5] = a[5];
      out[6] = a[6];
      out[7] = a[7];
      out[12] = a[12];
      out[13] = a[13];
      out[14] = a[14];
      out[15] = a[15];
    }
    out[0] = a00 * c - a20 * s;
    out[1] = a01 * c - a21 * s;
    out[2] = a02 * c - a22 * s;
    out[3] = a03 * c - a23 * s;
    out[8] = a00 * s + a20 * c;
    out[9] = a01 * s + a21 * c;
    out[10] = a02 * s + a22 * c;
    out[11] = a03 * s + a23 * c;
    return out;
  }
  /**
   * Rotates a matrix by the given angle around the Z axis
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to rotate
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static rotateZ(out, a, rad) {
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    let a00 = a[0];
    let a01 = a[1];
    let a02 = a[2];
    let a03 = a[3];
    let a10 = a[4];
    let a11 = a[5];
    let a12 = a[6];
    let a13 = a[7];
    if (a !== out) {
      out[8] = a[8];
      out[9] = a[9];
      out[10] = a[10];
      out[11] = a[11];
      out[12] = a[12];
      out[13] = a[13];
      out[14] = a[14];
      out[15] = a[15];
    }
    out[0] = a00 * c + a10 * s;
    out[1] = a01 * c + a11 * s;
    out[2] = a02 * c + a12 * s;
    out[3] = a03 * c + a13 * s;
    out[4] = a10 * c - a00 * s;
    out[5] = a11 * c - a01 * s;
    out[6] = a12 * c - a02 * s;
    out[7] = a13 * c - a03 * s;
    return out;
  }
  /**
   * Creates a {@link Mat4} from a vector translation
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.translate(dest, dest, vec);
   * @category Static
   *
   * @param out - {@link Mat4} receiving operation result
   * @param v - Translation vector
   * @returns `out`
   */
  static fromTranslation(out, v) {
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = 1;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = 1;
    out[11] = 0;
    out[12] = v[0];
    out[13] = v[1];
    out[14] = v[2];
    out[15] = 1;
    return out;
  }
  /**
   * Creates a {@link Mat4} from a vector scaling
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.scale(dest, dest, vec);
   * @category Static
   *
   * @param out - {@link Mat4} receiving operation result
   * @param v - Scaling vector
   * @returns `out`
   */
  static fromScaling(out, v) {
    out[0] = v[0];
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = v[1];
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = v[2];
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Creates a {@link Mat4} from a given angle around a given axis
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.rotate(dest, dest, rad, axis);
   * @category Static
   *
   * @param out - {@link Mat4} receiving operation result
   * @param rad - the angle to rotate the matrix by
   * @param axis - the axis to rotate around
   * @returns `out` or `null` if `axis` has a length of 0
   */
  static fromRotation(out, rad, axis) {
    let x = axis[0];
    let y = axis[1];
    let z = axis[2];
    let len = Math.sqrt(x * x + y * y + z * z);
    if (len < EPSILON) {
      return null;
    }
    len = 1 / len;
    x *= len;
    y *= len;
    z *= len;
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    const t = 1 - c;
    out[0] = x * x * t + c;
    out[1] = y * x * t + z * s;
    out[2] = z * x * t - y * s;
    out[3] = 0;
    out[4] = x * y * t - z * s;
    out[5] = y * y * t + c;
    out[6] = z * y * t + x * s;
    out[7] = 0;
    out[8] = x * z * t + y * s;
    out[9] = y * z * t - x * s;
    out[10] = z * z * t + c;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Creates a matrix from the given angle around the X axis
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.rotateX(dest, dest, rad);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static fromXRotation(out, rad) {
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = c;
    out[6] = s;
    out[7] = 0;
    out[8] = 0;
    out[9] = -s;
    out[10] = c;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Creates a matrix from the given angle around the Y axis
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.rotateY(dest, dest, rad);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static fromYRotation(out, rad) {
    let s = Math.sin(rad);
    let c = Math.cos(rad);
    out[0] = c;
    out[1] = 0;
    out[2] = -s;
    out[3] = 0;
    out[4] = 0;
    out[5] = 1;
    out[6] = 0;
    out[7] = 0;
    out[8] = s;
    out[9] = 0;
    out[10] = c;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Creates a matrix from the given angle around the Z axis
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.rotateZ(dest, dest, rad);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param rad - the angle to rotate the matrix by
   * @returns `out`
   */
  static fromZRotation(out, rad) {
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    out[0] = c;
    out[1] = s;
    out[2] = 0;
    out[3] = 0;
    out[4] = -s;
    out[5] = c;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = 1;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Creates a matrix from a quaternion rotation and vector translation
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.translate(dest, vec);
   *     let quatMat = mat4.create();
   *     quat4.toMat4(quat, quatMat);
   *     mat4.multiply(dest, quatMat);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param q - Rotation quaternion
   * @param v - Translation vector
   * @returns `out`
   */
  static fromRotationTranslation(out, q, v) {
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    out[0] = 1 - (yy + zz);
    out[1] = xy + wz;
    out[2] = xz - wy;
    out[3] = 0;
    out[4] = xy - wz;
    out[5] = 1 - (xx + zz);
    out[6] = yz + wx;
    out[7] = 0;
    out[8] = xz + wy;
    out[9] = yz - wx;
    out[10] = 1 - (xx + yy);
    out[11] = 0;
    out[12] = v[0];
    out[13] = v[1];
    out[14] = v[2];
    out[15] = 1;
    return out;
  }
  /**
   * Sets a {@link Mat4} from a {@link Quat2}.
   * @category Static
   *
   * @param out - Matrix
   * @param a - Dual Quaternion
   * @returns `out`
   */
  static fromQuat2(out, a) {
    const bx = -a[0];
    const by = -a[1];
    const bz = -a[2];
    const bw = a[3];
    const ax = a[4];
    const ay = a[5];
    const az = a[6];
    const aw = a[7];
    let magnitude = bx * bx + by * by + bz * bz + bw * bw;
    if (magnitude > 0) {
      tmpVec3[0] = (ax * bw + aw * bx + ay * bz - az * by) * 2 / magnitude;
      tmpVec3[1] = (ay * bw + aw * by + az * bx - ax * bz) * 2 / magnitude;
      tmpVec3[2] = (az * bw + aw * bz + ax * by - ay * bx) * 2 / magnitude;
    } else {
      tmpVec3[0] = (ax * bw + aw * bx + ay * bz - az * by) * 2;
      tmpVec3[1] = (ay * bw + aw * by + az * bx - ax * bz) * 2;
      tmpVec3[2] = (az * bw + aw * bz + ax * by - ay * bx) * 2;
    }
    _Mat4.fromRotationTranslation(out, a, tmpVec3);
    return out;
  }
  /**
   * Calculates a {@link Mat4} normal matrix (transpose inverse) from a {@link Mat4}
   * @category Static
   *
   * @param out - Matrix receiving operation result
   * @param a - Mat4 to derive the normal matrix from
   * @returns `out` or `null` if the matrix is not invertable
   */
  static normalFromMat4(out, a) {
    const a00 = a[0];
    const a01 = a[1];
    const a02 = a[2];
    const a03 = a[3];
    const a10 = a[4];
    const a11 = a[5];
    const a12 = a[6];
    const a13 = a[7];
    const a20 = a[8];
    const a21 = a[9];
    const a22 = a[10];
    const a23 = a[11];
    const a30 = a[12];
    const a31 = a[13];
    const a32 = a[14];
    const a33 = a[15];
    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;
    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) {
      return null;
    }
    det = 1 / det;
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[2] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[3] = 0;
    out[4] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[7] = 0;
    out[8] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[9] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Calculates a {@link Mat4} normal matrix (transpose inverse) from a {@link Mat4}
   * This version omits the calculation of the constant factor (1/determinant), so
   * any normals transformed with it will need to be renormalized.
   * From https://stackoverflow.com/a/27616419/25968
   * @category Static
   *
   * @param out - Matrix receiving operation result
   * @param a - Mat4 to derive the normal matrix from
   * @returns `out`
   */
  static normalFromMat4Fast(out, a) {
    const ax = a[0];
    const ay = a[1];
    const az = a[2];
    const bx = a[4];
    const by = a[5];
    const bz = a[6];
    const cx = a[8];
    const cy = a[9];
    const cz = a[10];
    out[0] = by * cz - cz * cy;
    out[1] = bz * cx - cx * cz;
    out[2] = bx * cy - cy * cx;
    out[3] = 0;
    out[4] = cy * az - cz * ay;
    out[5] = cz * ax - cx * az;
    out[6] = cx * ay - cy * ax;
    out[7] = 0;
    out[8] = ay * bz - az * by;
    out[9] = az * bx - ax * bz;
    out[10] = ax * by - ay * bx;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Returns the translation vector component of a transformation
   * matrix. If a matrix is built with fromRotationTranslation,
   * the returned vector will be the same as the translation vector
   * originally supplied.
   * @category Static
   *
   * @param  {vec3} out Vector to receive translation component
   * @param  {ReadonlyMat4} mat Matrix to be decomposed (input)
   * @return {vec3} out
   */
  static getTranslation(out, mat) {
    out[0] = mat[12];
    out[1] = mat[13];
    out[2] = mat[14];
    return out;
  }
  /**
   * Returns the scaling factor component of a transformation
   * matrix. If a matrix is built with fromRotationTranslationScale
   * with a normalized Quaternion parameter, the returned vector will be
   * the same as the scaling vector
   * originally supplied.
   * @category Static
   *
   * @param  {vec3} out Vector to receive scaling factor component
   * @param  {ReadonlyMat4} mat Matrix to be decomposed (input)
   * @return {vec3} out
   */
  static getScaling(out, mat) {
    const m11 = mat[0];
    const m12 = mat[1];
    const m13 = mat[2];
    const m21 = mat[4];
    const m22 = mat[5];
    const m23 = mat[6];
    const m31 = mat[8];
    const m32 = mat[9];
    const m33 = mat[10];
    out[0] = Math.sqrt(m11 * m11 + m12 * m12 + m13 * m13);
    out[1] = Math.sqrt(m21 * m21 + m22 * m22 + m23 * m23);
    out[2] = Math.sqrt(m31 * m31 + m32 * m32 + m33 * m33);
    return out;
  }
  /**
   * Returns a quaternion representing the rotational component
   * of a transformation matrix. If a matrix is built with
   * fromRotationTranslation, the returned quaternion will be the
   * same as the quaternion originally supplied.
   * @category Static
   *
   * @param out - Quaternion to receive the rotation component
   * @param mat - Matrix to be decomposed (input)
   * @return `out`
   */
  static getRotation(out, mat) {
    _Mat4.getScaling(tmpVec3, mat);
    const is1 = 1 / tmpVec3[0];
    const is2 = 1 / tmpVec3[1];
    const is3 = 1 / tmpVec3[2];
    const sm11 = mat[0] * is1;
    const sm12 = mat[1] * is2;
    const sm13 = mat[2] * is3;
    const sm21 = mat[4] * is1;
    const sm22 = mat[5] * is2;
    const sm23 = mat[6] * is3;
    const sm31 = mat[8] * is1;
    const sm32 = mat[9] * is2;
    const sm33 = mat[10] * is3;
    const trace = sm11 + sm22 + sm33;
    let S = 0;
    if (trace > 0) {
      S = Math.sqrt(trace + 1) * 2;
      out[3] = 0.25 * S;
      out[0] = (sm23 - sm32) / S;
      out[1] = (sm31 - sm13) / S;
      out[2] = (sm12 - sm21) / S;
    } else if (sm11 > sm22 && sm11 > sm33) {
      S = Math.sqrt(1 + sm11 - sm22 - sm33) * 2;
      out[3] = (sm23 - sm32) / S;
      out[0] = 0.25 * S;
      out[1] = (sm12 + sm21) / S;
      out[2] = (sm31 + sm13) / S;
    } else if (sm22 > sm33) {
      S = Math.sqrt(1 + sm22 - sm11 - sm33) * 2;
      out[3] = (sm31 - sm13) / S;
      out[0] = (sm12 + sm21) / S;
      out[1] = 0.25 * S;
      out[2] = (sm23 + sm32) / S;
    } else {
      S = Math.sqrt(1 + sm33 - sm11 - sm22) * 2;
      out[3] = (sm12 - sm21) / S;
      out[0] = (sm31 + sm13) / S;
      out[1] = (sm23 + sm32) / S;
      out[2] = 0.25 * S;
    }
    return out;
  }
  /**
   * Decomposes a transformation matrix into its rotation, translation
   * and scale components. Returns only the rotation component
   * @category Static
   *
   * @param out_r - Quaternion to receive the rotation component
   * @param out_t - Vector to receive the translation vector
   * @param out_s - Vector to receive the scaling factor
   * @param mat - Matrix to be decomposed (input)
   * @returns `out_r`
   */
  static decompose(out_r, out_t, out_s, mat) {
    out_t[0] = mat[12];
    out_t[1] = mat[13];
    out_t[2] = mat[14];
    const m11 = mat[0];
    const m12 = mat[1];
    const m13 = mat[2];
    const m21 = mat[4];
    const m22 = mat[5];
    const m23 = mat[6];
    const m31 = mat[8];
    const m32 = mat[9];
    const m33 = mat[10];
    out_s[0] = Math.sqrt(m11 * m11 + m12 * m12 + m13 * m13);
    out_s[1] = Math.sqrt(m21 * m21 + m22 * m22 + m23 * m23);
    out_s[2] = Math.sqrt(m31 * m31 + m32 * m32 + m33 * m33);
    const is1 = 1 / out_s[0];
    const is2 = 1 / out_s[1];
    const is3 = 1 / out_s[2];
    const sm11 = m11 * is1;
    const sm12 = m12 * is2;
    const sm13 = m13 * is3;
    const sm21 = m21 * is1;
    const sm22 = m22 * is2;
    const sm23 = m23 * is3;
    const sm31 = m31 * is1;
    const sm32 = m32 * is2;
    const sm33 = m33 * is3;
    const trace = sm11 + sm22 + sm33;
    let S = 0;
    if (trace > 0) {
      S = Math.sqrt(trace + 1) * 2;
      out_r[3] = 0.25 * S;
      out_r[0] = (sm23 - sm32) / S;
      out_r[1] = (sm31 - sm13) / S;
      out_r[2] = (sm12 - sm21) / S;
    } else if (sm11 > sm22 && sm11 > sm33) {
      S = Math.sqrt(1 + sm11 - sm22 - sm33) * 2;
      out_r[3] = (sm23 - sm32) / S;
      out_r[0] = 0.25 * S;
      out_r[1] = (sm12 + sm21) / S;
      out_r[2] = (sm31 + sm13) / S;
    } else if (sm22 > sm33) {
      S = Math.sqrt(1 + sm22 - sm11 - sm33) * 2;
      out_r[3] = (sm31 - sm13) / S;
      out_r[0] = (sm12 + sm21) / S;
      out_r[1] = 0.25 * S;
      out_r[2] = (sm23 + sm32) / S;
    } else {
      S = Math.sqrt(1 + sm33 - sm11 - sm22) * 2;
      out_r[3] = (sm12 - sm21) / S;
      out_r[0] = (sm31 + sm13) / S;
      out_r[1] = (sm23 + sm32) / S;
      out_r[2] = 0.25 * S;
    }
    return out_r;
  }
  /**
   * Creates a matrix from a quaternion rotation, vector translation and vector scale
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.translate(dest, vec);
   *     let quatMat = mat4.create();
   *     quat4.toMat4(quat, quatMat);
   *     mat4.multiply(dest, quatMat);
   *     mat4.scale(dest, scale);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param q - Rotation quaternion
   * @param v - Translation vector
   * @param s - Scaling vector
   * @returns `out`
   */
  static fromRotationTranslationScale(out, q, v, s) {
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    const sx = s[0];
    const sy = s[1];
    const sz = s[2];
    out[0] = (1 - (yy + zz)) * sx;
    out[1] = (xy + wz) * sx;
    out[2] = (xz - wy) * sx;
    out[3] = 0;
    out[4] = (xy - wz) * sy;
    out[5] = (1 - (xx + zz)) * sy;
    out[6] = (yz + wx) * sy;
    out[7] = 0;
    out[8] = (xz + wy) * sz;
    out[9] = (yz - wx) * sz;
    out[10] = (1 - (xx + yy)) * sz;
    out[11] = 0;
    out[12] = v[0];
    out[13] = v[1];
    out[14] = v[2];
    out[15] = 1;
    return out;
  }
  /**
   * Creates a matrix from a quaternion rotation, vector translation and vector scale, rotating and scaling around the given origin
   * This is equivalent to (but much faster than):
   *
   *     mat4.identity(dest);
   *     mat4.translate(dest, vec);
   *     mat4.translate(dest, origin);
   *     let quatMat = mat4.create();
   *     quat4.toMat4(quat, quatMat);
   *     mat4.multiply(dest, quatMat);
   *     mat4.scale(dest, scale)
   *     mat4.translate(dest, negativeOrigin);
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param q - Rotation quaternion
   * @param v - Translation vector
   * @param s - Scaling vector
   * @param o - The origin vector around which to scale and rotate
   * @returns `out`
   */
  static fromRotationTranslationScaleOrigin(out, q, v, s, o) {
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    const sx = s[0];
    const sy = s[1];
    const sz = s[2];
    const ox = o[0];
    const oy = o[1];
    const oz = o[2];
    const out0 = (1 - (yy + zz)) * sx;
    const out1 = (xy + wz) * sx;
    const out2 = (xz - wy) * sx;
    const out4 = (xy - wz) * sy;
    const out5 = (1 - (xx + zz)) * sy;
    const out6 = (yz + wx) * sy;
    const out8 = (xz + wy) * sz;
    const out9 = (yz - wx) * sz;
    const out10 = (1 - (xx + yy)) * sz;
    out[0] = out0;
    out[1] = out1;
    out[2] = out2;
    out[3] = 0;
    out[4] = out4;
    out[5] = out5;
    out[6] = out6;
    out[7] = 0;
    out[8] = out8;
    out[9] = out9;
    out[10] = out10;
    out[11] = 0;
    out[12] = v[0] + ox - (out0 * ox + out4 * oy + out8 * oz);
    out[13] = v[1] + oy - (out1 * ox + out5 * oy + out9 * oz);
    out[14] = v[2] + oz - (out2 * ox + out6 * oy + out10 * oz);
    out[15] = 1;
    return out;
  }
  /**
   * Calculates a 4x4 matrix from the given quaternion
   * @category Static
   *
   * @param out - mat4 receiving operation result
   * @param q - Quaternion to create matrix from
   * @returns `out`
   */
  static fromQuat(out, q) {
    const x = q[0];
    const y = q[1];
    const z = q[2];
    const w = q[3];
    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const yx = y * x2;
    const yy = y * y2;
    const zx = z * x2;
    const zy = z * y2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;
    out[0] = 1 - yy - zz;
    out[1] = yx + wz;
    out[2] = zx - wy;
    out[3] = 0;
    out[4] = yx - wz;
    out[5] = 1 - xx - zz;
    out[6] = zy + wx;
    out[7] = 0;
    out[8] = zx + wy;
    out[9] = zy - wx;
    out[10] = 1 - xx - yy;
    out[11] = 0;
    out[12] = 0;
    out[13] = 0;
    out[14] = 0;
    out[15] = 1;
    return out;
  }
  /**
   * Generates a frustum matrix with the given bounds
   * The near/far clip planes correspond to a normalized device coordinate Z range of [-1, 1],
   * which matches WebGL/OpenGL's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far -  Far bound of the frustum, can be null or Infinity
   * @returns `out`
   */
  static frustumNO(out, left, right, bottom, top, near, far = Infinity) {
    const rl = 1 / (right - left);
    const tb = 1 / (top - bottom);
    out[0] = near * 2 * rl;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = near * 2 * tb;
    out[6] = 0;
    out[7] = 0;
    out[8] = (right + left) * rl;
    out[9] = (top + bottom) * tb;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[15] = 0;
    if (far != null && far !== Infinity) {
      const nf = 1 / (near - far);
      out[10] = (far + near) * nf;
      out[14] = 2 * far * near * nf;
    } else {
      out[10] = -1;
      out[14] = -2 * near;
    }
    return out;
  }
  /**
   * Alias for {@link Mat4.frustumNO}
   * @category Static
   * @deprecated Use {@link Mat4.frustumNO} or {@link Mat4.frustumZO} explicitly
   */
  static frustum(out, left, right, bottom, top, near, far = Infinity) {
    return out;
  }
  /**
   * Generates a frustum matrix with the given bounds
   * The near/far clip planes correspond to a normalized device coordinate Z range of [0, 1],
   * which matches WebGPU/Vulkan/DirectX/Metal's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum, can be null or Infinity
   * @returns `out`
   */
  static frustumZO(out, left, right, bottom, top, near, far = Infinity) {
    const rl = 1 / (right - left);
    const tb = 1 / (top - bottom);
    out[0] = near * 2 * rl;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = near * 2 * tb;
    out[6] = 0;
    out[7] = 0;
    out[8] = (right + left) * rl;
    out[9] = (top + bottom) * tb;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[15] = 0;
    if (far != null && far !== Infinity) {
      const nf = 1 / (near - far);
      out[10] = far * nf;
      out[14] = far * near * nf;
    } else {
      out[10] = -1;
      out[14] = -near;
    }
    return out;
  }
  /**
   * Generates a perspective projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [-1, 1],
   * which matches WebGL/OpenGL's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param fovy - Vertical field of view in radians
   * @param aspect - Aspect ratio. typically viewport width/height
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum, can be null or Infinity
   * @returns `out`
   */
  static perspectiveNO(out, fovy, aspect, near, far = Infinity) {
    const f = 1 / Math.tan(fovy / 2);
    out[0] = f / aspect;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = f;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[15] = 0;
    if (far != null && far !== Infinity) {
      const nf = 1 / (near - far);
      out[10] = (far + near) * nf;
      out[14] = 2 * far * near * nf;
    } else {
      out[10] = -1;
      out[14] = -2 * near;
    }
    return out;
  }
  /**
   * Alias for {@link Mat4.perspectiveNO}
   * @category Static
   * @deprecated Use {@link Mat4.perspectiveNO} or {@link Mat4.perspectiveZO} explicitly
   */
  static perspective(out, fovy, aspect, near, far = Infinity) {
    return out;
  }
  /**
   * Generates a perspective projection matrix suitable for WebGPU with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [0, 1],
   * which matches WebGPU/Vulkan/DirectX/Metal's clip volume.
   * Passing null/undefined/no value for far will generate infinite projection matrix.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param fovy - Vertical field of view in radians
   * @param aspect - Aspect ratio. typically viewport width/height
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum, can be null or Infinity
   * @returns `out`
   */
  static perspectiveZO(out, fovy, aspect, near, far = Infinity) {
    const f = 1 / Math.tan(fovy / 2);
    out[0] = f / aspect;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = f;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[15] = 0;
    if (far != null && far !== Infinity) {
      const nf = 1 / (near - far);
      out[10] = far * nf;
      out[14] = far * near * nf;
    } else {
      out[10] = -1;
      out[14] = -near;
    }
    return out;
  }
  /**
   * Generates a perspective projection matrix with the given field of view.
   * This is primarily useful for generating projection matrices to be used
   * with the still experiemental WebVR API.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param fov - Object containing the following values: upDegrees, downDegrees, leftDegrees, rightDegrees
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum
   * @returns `out`
   * @deprecated
   */
  static perspectiveFromFieldOfView(out, fov, near, far) {
    const upTan = Math.tan(fov.upDegrees * Math.PI / 180);
    const downTan = Math.tan(fov.downDegrees * Math.PI / 180);
    const leftTan = Math.tan(fov.leftDegrees * Math.PI / 180);
    const rightTan = Math.tan(fov.rightDegrees * Math.PI / 180);
    const xScale = 2 / (leftTan + rightTan);
    const yScale = 2 / (upTan + downTan);
    out[0] = xScale;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = yScale;
    out[6] = 0;
    out[7] = 0;
    out[8] = -((leftTan - rightTan) * xScale * 0.5);
    out[9] = (upTan - downTan) * yScale * 0.5;
    out[10] = far / (near - far);
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[14] = far * near / (near - far);
    out[15] = 0;
    return out;
  }
  /**
   * Generates a orthogonal projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [-1, 1],
   * which matches WebGL/OpenGL's clip volume.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum
   * @returns `out`
   */
  static orthoNO(out, left, right, bottom, top, near, far) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);
    out[0] = -2 * lr;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = -2 * bt;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = 2 * nf;
    out[11] = 0;
    out[12] = (left + right) * lr;
    out[13] = (top + bottom) * bt;
    out[14] = (far + near) * nf;
    out[15] = 1;
    return out;
  }
  /**
   * Alias for {@link Mat4.orthoNO}
   * @category Static
   * @deprecated Use {@link Mat4.orthoNO} or {@link Mat4.orthoZO} explicitly
   */
  static ortho(out, left, right, bottom, top, near, far) {
    return out;
  }
  /**
   * Generates a orthogonal projection matrix with the given bounds.
   * The near/far clip planes correspond to a normalized device coordinate Z range of [0, 1],
   * which matches WebGPU/Vulkan/DirectX/Metal's clip volume.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param left - Left bound of the frustum
   * @param right - Right bound of the frustum
   * @param bottom - Bottom bound of the frustum
   * @param top - Top bound of the frustum
   * @param near - Near bound of the frustum
   * @param far - Far bound of the frustum
   * @returns `out`
   */
  static orthoZO(out, left, right, bottom, top, near, far) {
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);
    out[0] = -2 * lr;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = -2 * bt;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = nf;
    out[11] = 0;
    out[12] = (left + right) * lr;
    out[13] = (top + bottom) * bt;
    out[14] = near * nf;
    out[15] = 1;
    return out;
  }
  /**
   * Generates a look-at matrix with the given eye position, focal point, and up axis.
   * If you want a matrix that actually makes an object look at another object, you should use targetTo instead.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param eye - Position of the viewer
   * @param center - Point the viewer is looking at
   * @param up - vec3 pointing up
   * @returns `out`
   */
  static lookAt(out, eye, center, up) {
    const eyex = eye[0];
    const eyey = eye[1];
    const eyez = eye[2];
    const upx = up[0];
    const upy = up[1];
    const upz = up[2];
    const centerx = center[0];
    const centery = center[1];
    const centerz = center[2];
    if (Math.abs(eyex - centerx) < EPSILON && Math.abs(eyey - centery) < EPSILON && Math.abs(eyez - centerz) < EPSILON) {
      return _Mat4.identity(out);
    }
    let z0 = eyex - centerx;
    let z1 = eyey - centery;
    let z2 = eyez - centerz;
    let len = 1 / Math.sqrt(z0 * z0 + z1 * z1 + z2 * z2);
    z0 *= len;
    z1 *= len;
    z2 *= len;
    let x0 = upy * z2 - upz * z1;
    let x1 = upz * z0 - upx * z2;
    let x2 = upx * z1 - upy * z0;
    len = Math.sqrt(x0 * x0 + x1 * x1 + x2 * x2);
    if (!len) {
      x0 = 0;
      x1 = 0;
      x2 = 0;
    } else {
      len = 1 / len;
      x0 *= len;
      x1 *= len;
      x2 *= len;
    }
    let y0 = z1 * x2 - z2 * x1;
    let y1 = z2 * x0 - z0 * x2;
    let y2 = z0 * x1 - z1 * x0;
    len = Math.sqrt(y0 * y0 + y1 * y1 + y2 * y2);
    if (!len) {
      y0 = 0;
      y1 = 0;
      y2 = 0;
    } else {
      len = 1 / len;
      y0 *= len;
      y1 *= len;
      y2 *= len;
    }
    out[0] = x0;
    out[1] = y0;
    out[2] = z0;
    out[3] = 0;
    out[4] = x1;
    out[5] = y1;
    out[6] = z1;
    out[7] = 0;
    out[8] = x2;
    out[9] = y2;
    out[10] = z2;
    out[11] = 0;
    out[12] = -(x0 * eyex + x1 * eyey + x2 * eyez);
    out[13] = -(y0 * eyex + y1 * eyey + y2 * eyez);
    out[14] = -(z0 * eyex + z1 * eyey + z2 * eyez);
    out[15] = 1;
    return out;
  }
  /**
   * Generates a matrix that makes something look at something else.
   * @category Static
   *
   * @param out - mat4 frustum matrix will be written into
   * @param eye - Position of the viewer
   * @param target - Point the viewer is looking at
   * @param up - vec3 pointing up
   * @returns `out`
   */
  static targetTo(out, eye, target, up) {
    const eyex = eye[0];
    const eyey = eye[1];
    const eyez = eye[2];
    const upx = up[0];
    const upy = up[1];
    const upz = up[2];
    let z0 = eyex - target[0];
    let z1 = eyey - target[1];
    let z2 = eyez - target[2];
    let len = z0 * z0 + z1 * z1 + z2 * z2;
    if (len > 0) {
      len = 1 / Math.sqrt(len);
      z0 *= len;
      z1 *= len;
      z2 *= len;
    }
    let x0 = upy * z2 - upz * z1;
    let x1 = upz * z0 - upx * z2;
    let x2 = upx * z1 - upy * z0;
    len = x0 * x0 + x1 * x1 + x2 * x2;
    if (len > 0) {
      len = 1 / Math.sqrt(len);
      x0 *= len;
      x1 *= len;
      x2 *= len;
    }
    out[0] = x0;
    out[1] = x1;
    out[2] = x2;
    out[3] = 0;
    out[4] = z1 * x2 - z2 * x1;
    out[5] = z2 * x0 - z0 * x2;
    out[6] = z0 * x1 - z1 * x0;
    out[7] = 0;
    out[8] = z0;
    out[9] = z1;
    out[10] = z2;
    out[11] = 0;
    out[12] = eyex;
    out[13] = eyey;
    out[14] = eyez;
    out[15] = 1;
    return out;
  }
  /**
   * Returns Frobenius norm of a {@link Mat4}
   * @category Static
   *
   * @param a - the matrix to calculate Frobenius norm of
   * @returns Frobenius norm
   */
  static frob(a) {
    return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2] + a[3] * a[3] + a[4] * a[4] + a[5] * a[5] + a[6] * a[6] + a[7] * a[7] + a[8] * a[8] + a[9] * a[9] + a[10] * a[10] + a[11] * a[11] + a[12] * a[12] + a[13] * a[13] + a[14] * a[14] + a[15] * a[15]);
  }
  /**
   * Adds two {@link Mat4}'s
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the first operand
   * @param b - the second operand
   * @returns `out`
   */
  static add(out, a, b) {
    out[0] = a[0] + b[0];
    out[1] = a[1] + b[1];
    out[2] = a[2] + b[2];
    out[3] = a[3] + b[3];
    out[4] = a[4] + b[4];
    out[5] = a[5] + b[5];
    out[6] = a[6] + b[6];
    out[7] = a[7] + b[7];
    out[8] = a[8] + b[8];
    out[9] = a[9] + b[9];
    out[10] = a[10] + b[10];
    out[11] = a[11] + b[11];
    out[12] = a[12] + b[12];
    out[13] = a[13] + b[13];
    out[14] = a[14] + b[14];
    out[15] = a[15] + b[15];
    return out;
  }
  /**
   * Subtracts matrix b from matrix a
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the first operand
   * @param b - the second operand
   * @returns `out`
   */
  static subtract(out, a, b) {
    out[0] = a[0] - b[0];
    out[1] = a[1] - b[1];
    out[2] = a[2] - b[2];
    out[3] = a[3] - b[3];
    out[4] = a[4] - b[4];
    out[5] = a[5] - b[5];
    out[6] = a[6] - b[6];
    out[7] = a[7] - b[7];
    out[8] = a[8] - b[8];
    out[9] = a[9] - b[9];
    out[10] = a[10] - b[10];
    out[11] = a[11] - b[11];
    out[12] = a[12] - b[12];
    out[13] = a[13] - b[13];
    out[14] = a[14] - b[14];
    out[15] = a[15] - b[15];
    return out;
  }
  /**
   * Alias for {@link Mat4.subtract}
   * @category Static
   */
  static sub(out, a, b) {
    return out;
  }
  /**
   * Multiply each element of the matrix by a scalar.
   * @category Static
   *
   * @param out - the receiving matrix
   * @param a - the matrix to scale
   * @param b - amount to scale the matrix's elements by
   * @returns `out`
   */
  static multiplyScalar(out, a, b) {
    out[0] = a[0] * b;
    out[1] = a[1] * b;
    out[2] = a[2] * b;
    out[3] = a[3] * b;
    out[4] = a[4] * b;
    out[5] = a[5] * b;
    out[6] = a[6] * b;
    out[7] = a[7] * b;
    out[8] = a[8] * b;
    out[9] = a[9] * b;
    out[10] = a[10] * b;
    out[11] = a[11] * b;
    out[12] = a[12] * b;
    out[13] = a[13] * b;
    out[14] = a[14] * b;
    out[15] = a[15] * b;
    return out;
  }
  /**
   * Adds two mat4's after multiplying each element of the second operand by a scalar value.
   * @category Static
   *
   * @param out - the receiving vector
   * @param a - the first operand
   * @param b - the second operand
   * @param scale - the amount to scale b's elements by before adding
   * @returns `out`
   */
  static multiplyScalarAndAdd(out, a, b, scale) {
    out[0] = a[0] + b[0] * scale;
    out[1] = a[1] + b[1] * scale;
    out[2] = a[2] + b[2] * scale;
    out[3] = a[3] + b[3] * scale;
    out[4] = a[4] + b[4] * scale;
    out[5] = a[5] + b[5] * scale;
    out[6] = a[6] + b[6] * scale;
    out[7] = a[7] + b[7] * scale;
    out[8] = a[8] + b[8] * scale;
    out[9] = a[9] + b[9] * scale;
    out[10] = a[10] + b[10] * scale;
    out[11] = a[11] + b[11] * scale;
    out[12] = a[12] + b[12] * scale;
    out[13] = a[13] + b[13] * scale;
    out[14] = a[14] + b[14] * scale;
    out[15] = a[15] + b[15] * scale;
    return out;
  }
  /**
   * Returns whether or not two {@link Mat4}s have exactly the same elements in the same position (when compared with ===)
   * @category Static
   *
   * @param a - The first matrix.
   * @param b - The second matrix.
   * @returns True if the matrices are equal, false otherwise.
   */
  static exactEquals(a, b) {
    return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[4] === b[4] && a[5] === b[5] && a[6] === b[6] && a[7] === b[7] && a[8] === b[8] && a[9] === b[9] && a[10] === b[10] && a[11] === b[11] && a[12] === b[12] && a[13] === b[13] && a[14] === b[14] && a[15] === b[15];
  }
  /**
   * Returns whether or not two {@link Mat4}s have approximately the same elements in the same position.
   * @category Static
   *
   * @param a - The first matrix.
   * @param b - The second matrix.
   * @returns True if the matrices are equal, false otherwise.
   */
  static equals(a, b) {
    const a0 = a[0];
    const a1 = a[1];
    const a2 = a[2];
    const a3 = a[3];
    const a4 = a[4];
    const a5 = a[5];
    const a6 = a[6];
    const a7 = a[7];
    const a8 = a[8];
    const a9 = a[9];
    const a10 = a[10];
    const a11 = a[11];
    const a12 = a[12];
    const a13 = a[13];
    const a14 = a[14];
    const a15 = a[15];
    const b0 = b[0];
    const b1 = b[1];
    const b2 = b[2];
    const b3 = b[3];
    const b4 = b[4];
    const b5 = b[5];
    const b6 = b[6];
    const b7 = b[7];
    const b8 = b[8];
    const b9 = b[9];
    const b10 = b[10];
    const b11 = b[11];
    const b12 = b[12];
    const b13 = b[13];
    const b14 = b[14];
    const b15 = b[15];
    return Math.abs(a0 - b0) <= EPSILON * Math.max(1, Math.abs(a0), Math.abs(b0)) && Math.abs(a1 - b1) <= EPSILON * Math.max(1, Math.abs(a1), Math.abs(b1)) && Math.abs(a2 - b2) <= EPSILON * Math.max(1, Math.abs(a2), Math.abs(b2)) && Math.abs(a3 - b3) <= EPSILON * Math.max(1, Math.abs(a3), Math.abs(b3)) && Math.abs(a4 - b4) <= EPSILON * Math.max(1, Math.abs(a4), Math.abs(b4)) && Math.abs(a5 - b5) <= EPSILON * Math.max(1, Math.abs(a5), Math.abs(b5)) && Math.abs(a6 - b6) <= EPSILON * Math.max(1, Math.abs(a6), Math.abs(b6)) && Math.abs(a7 - b7) <= EPSILON * Math.max(1, Math.abs(a7), Math.abs(b7)) && Math.abs(a8 - b8) <= EPSILON * Math.max(1, Math.abs(a8), Math.abs(b8)) && Math.abs(a9 - b9) <= EPSILON * Math.max(1, Math.abs(a9), Math.abs(b9)) && Math.abs(a10 - b10) <= EPSILON * Math.max(1, Math.abs(a10), Math.abs(b10)) && Math.abs(a11 - b11) <= EPSILON * Math.max(1, Math.abs(a11), Math.abs(b11)) && Math.abs(a12 - b12) <= EPSILON * Math.max(1, Math.abs(a12), Math.abs(b12)) && Math.abs(a13 - b13) <= EPSILON * Math.max(1, Math.abs(a13), Math.abs(b13)) && Math.abs(a14 - b14) <= EPSILON * Math.max(1, Math.abs(a14), Math.abs(b14)) && Math.abs(a15 - b15) <= EPSILON * Math.max(1, Math.abs(a15), Math.abs(b15));
  }
  /**
   * Returns a string representation of a {@link Mat4}
   * @category Static
   *
   * @param a - matrix to represent as a string
   * @returns string representation of the matrix
   */
  static str(a) {
    return `Mat4(${a.join(", ")})`;
  }
};
var tmpVec3 = new Float32Array(3);
Mat4.prototype.mul = Mat4.prototype.multiply;
Mat4.sub = Mat4.subtract;
Mat4.mul = Mat4.multiply;
Mat4.frustum = Mat4.frustumNO;
Mat4.perspective = Mat4.perspectiveNO;
Mat4.ortho = Mat4.orthoNO;

// node_modules/@ungap/structured-clone/esm/types.js
var VOID = -1;
var PRIMITIVE = 0;
var ARRAY = 1;
var OBJECT = 2;
var DATE = 3;
var REGEXP = 4;
var MAP = 5;
var SET = 6;
var ERROR = 7;
var BIGINT = 8;

// node_modules/@ungap/structured-clone/esm/deserialize.js
var { defineProperty } = Object;
var env = typeof self === "object" ? self : globalThis;
var guard = (name, init) => {
  switch (name) {
    case "Function":
    case "SharedWorker":
    case "Worker":
    case "eval":
    case "setInterval":
    case "setTimeout":
      throw new TypeError("unable to deserialize " + name);
  }
  return new env[name](init);
};
var deserializer = ($, _) => {
  const as = (out, index) => {
    $.set(index, out);
    return out;
  };
  const unpair = (index) => {
    if ($.has(index))
      return $.get(index);
    const [type, value] = _[index];
    switch (type) {
      case PRIMITIVE:
      case VOID:
        return as(value, index);
      case ARRAY: {
        const arr = as([], index);
        for (const index2 of value)
          arr.push(unpair(index2));
        return arr;
      }
      case OBJECT: {
        const object = as({}, index);
        for (const [key, index2] of value) {
          const k = unpair(key), value2 = unpair(index2);
          if (k === "__proto__") defineProperty(object, k, {
            value: value2,
            configurable: true,
            enumerable: true,
            writable: true
          });
          else object[k] = value2;
        }
        return object;
      }
      case DATE:
        return as(new Date(value), index);
      case REGEXP: {
        const { source, flags } = value;
        return as(new RegExp(source, flags), index);
      }
      case MAP: {
        const map = as(/* @__PURE__ */ new Map(), index);
        for (const [key, index2] of value)
          map.set(unpair(key), unpair(index2));
        return map;
      }
      case SET: {
        const set = as(/* @__PURE__ */ new Set(), index);
        for (const index2 of value)
          set.add(unpair(index2));
        return set;
      }
      case ERROR: {
        const { name, message } = value;
        return as(
          typeof env[name] === "function" ? guard(name, message) : new Error(message),
          index
        );
      }
      case BIGINT:
        return as(BigInt(value), index);
      case "BigInt":
        return as(Object(BigInt(value)), index);
      case "ArrayBuffer":
        return as(new Uint8Array(value).buffer, value);
      case "DataView": {
        const { buffer } = new Uint8Array(value);
        return as(new DataView(buffer), value);
      }
      case "-0":
        return -0;
    }
    return as(guard(type, value), index);
  };
  return unpair;
};
var deserialize = (serialized) => deserializer(/* @__PURE__ */ new Map(), serialized)(0);

// node_modules/@ungap/structured-clone/esm/serialize.js
var EMPTY = "";
var { toString } = {};
var { keys, is } = Object;
var typeOf = (value) => {
  const type = typeof value;
  if (type !== "object" || !value)
    return [PRIMITIVE, type];
  const asString = toString.call(value).slice(8, -1);
  switch (asString) {
    case "Array":
      return [ARRAY, EMPTY];
    case "Object":
      return [OBJECT, EMPTY];
    case "Date":
      return [DATE, EMPTY];
    case "RegExp":
      return [REGEXP, EMPTY];
    case "Map":
      return [MAP, EMPTY];
    case "Set":
      return [SET, EMPTY];
    case "DataView":
      return [ARRAY, asString];
  }
  if (asString.includes("Array"))
    return [ARRAY, asString];
  if (value instanceof Error)
    return [ERROR, value.name || "Error"];
  return [OBJECT, asString];
};
var shouldSkip = ([TYPE, type]) => TYPE === PRIMITIVE && (type === "function" || type === "symbol");
var serializer = (strict, json, $, _) => {
  const as = (out, value) => {
    const index = _.push(out) - 1;
    $.set(value, index);
    return index;
  };
  const pair = (value) => {
    if ($.has(value))
      return $.get(value);
    let [TYPE, type] = typeOf(value);
    switch (TYPE) {
      case PRIMITIVE: {
        let entry = value;
        switch (type) {
          case "bigint":
            TYPE = BIGINT;
            entry = value.toString();
            break;
          case "number":
            if (!value && is(value, -0))
              return _.push(["-0"]) - 1;
            break;
          case "function":
          case "symbol":
            if (strict)
              throw new TypeError("unable to serialize " + type);
            entry = null;
            break;
          case "undefined":
            return as([VOID], value);
        }
        return as([TYPE, entry], value);
      }
      case ARRAY: {
        if (type) {
          let spread = value;
          if (type === "DataView") {
            spread = new Uint8Array(value.buffer);
          } else if (type === "ArrayBuffer") {
            spread = new Uint8Array(value);
          }
          return as([type, [...spread]], value);
        }
        const arr = [];
        const index = as([TYPE, arr], value);
        for (const entry of value)
          arr.push(pair(entry));
        return index;
      }
      case OBJECT: {
        if (type) {
          switch (type) {
            case "BigInt":
              return as([type, value.toString()], value);
            case "Boolean":
            case "Number":
            case "String":
              return as([type, value.valueOf()], value);
          }
        }
        if (json && "toJSON" in value)
          return pair(value.toJSON());
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const key of keys(value)) {
          if (strict || !shouldSkip(typeOf(value[key])))
            entries.push([pair(key), pair(value[key])]);
        }
        return index;
      }
      case DATE:
        return as([TYPE, isNaN(value.getTime()) ? EMPTY : value.toISOString()], value);
      case REGEXP: {
        const { source, flags } = value;
        return as([TYPE, { source, flags }], value);
      }
      case MAP: {
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const [key, entry] of value) {
          if (strict || !(shouldSkip(typeOf(key)) || shouldSkip(typeOf(entry))))
            entries.push([pair(key), pair(entry)]);
        }
        return index;
      }
      case SET: {
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const entry of value) {
          if (strict || !shouldSkip(typeOf(entry)))
            entries.push(pair(entry));
        }
        return index;
      }
    }
    const { message } = value;
    return as([TYPE, { name: type, message }], value);
  };
  return pair;
};
var serialize = (value, { json, lossy } = {}) => {
  const _ = [];
  return serializer(!(json || lossy), !!json, /* @__PURE__ */ new Map(), _)(value), _;
};

// node_modules/@ungap/structured-clone/esm/index.js
var esm_default = typeof structuredClone === "function" ? (
  /* c8 ignore start */
  (any, options) => options && ("json" in options || "lossy" in options) ? deserialize(serialize(any, options)) : structuredClone(any)
) : (any, options) => deserialize(serialize(any, options));

// node_modules/bezier-easing/src/index.js
function LinearEasing(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x;
}
var { min, max, cbrt, sqrt, acos, cos } = Math;
var x2t = (x, a, b, c) => {
  const j = 1 / max(c, sqrt(x));
  const k = x * j;
  const l = k * j;
  const s = c * j;
  const q = b * l;
  const m = s * s + q;
  const h = -s * (s * s + 1.5 * q) - a * k * l;
  const D = h * h - m * m * m;
  let v;
  if (!m || D > 1e-12 * h * h) {
    const U = -cbrt(h < 0 ? h - sqrt(D) : h + sqrt(D));
    v = U + m / U || 0;
  } else {
    const r = sqrt(m);
    v = 2 * r * cos(acos(max(-1, min(1, -h / (m * r)))) / 3);
  }
  return min(1, k / (v + s));
};
var Y = (t, ay, by, cy) => ((ay * t + by) * t + cy) * t;
function bezier(mX1, mY1, mX2, mY2) {
  if (!(0 <= mX1 && mX1 <= 1 && 0 <= mX2 && mX2 <= 1)) {
    throw new Error("bezier x values must be in [0, 1] range");
  }
  if (mX1 === mY1 && mX2 === mY2) {
    return LinearEasing;
  }
  const a = (3 * mX1 - 3 * mX2 + 1) / 2;
  const b = mX2 - 2 * mX1;
  const c = mX1;
  const ay = 3 * mY1 - 3 * mY2 + 1;
  const by = 3 * (mY2 - 2 * mY1);
  const cy = 3 * mY1;
  return function BezierEasing(x) {
    if (!(x > 0 && x < 1)) {
      return LinearEasing(x);
    }
    return Y(x2t(x, a, b, c), ay, by, cy);
  };
}

// node_modules/@applemusic-like-lyrics/core/dist/amll-core.mjs
function channelToLinear(value) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
function srgbToOkLab(rgb) {
  const [red, green, blue] = rgb;
  const linearRed = channelToLinear(red);
  const linearGreen = channelToLinear(green);
  const linearBlue = channelToLinear(blue);
  const l = Math.cbrt(0.4122214708 * linearRed + 0.5363325363 * linearGreen + 0.0514459929 * linearBlue);
  const m = Math.cbrt(0.2119034982 * linearRed + 0.6806995451 * linearGreen + 0.1073969566 * linearBlue);
  const s = Math.cbrt(0.0883024619 * linearRed + 0.2817188376 * linearGreen + 0.6299787005 * linearBlue);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}
var TAU$1 = Math.PI * 2;
var DEG_TO_RAD2 = Math.PI / 180;
var DEFAULT_COLORS = [
  [
    0.09,
    0.09,
    0.11
  ],
  [
    0.13,
    0.13,
    0.16
  ],
  [
    0.07,
    0.07,
    0.09
  ],
  [
    0.11,
    0.11,
    0.13
  ]
];
var DEFAULT_OKLAB_COLORS$1 = new Float32Array(DEFAULT_COLORS.flatMap(srgbToOkLab));
function clamp(x, min2, max2) {
  return Math.min(Math.max(x, min2), max2);
}
function clamp01(x) {
  return clamp(x, 0, 1);
}
function clampPositive(x) {
  return Math.max(0, x);
}
var p = (cx, cy, x, y, ur = 0, vr = 0, up = 1, vp = 1) => Object.freeze({
  cx,
  cy,
  x,
  y,
  ur,
  vr,
  up,
  vp
});
var preset = (width, height, conf) => Object.freeze({
  width,
  height,
  conf
});
var CONTROL_POINT_PRESETS = [
  preset(5, 5, [
    p(0, 0, -1, -1, 0, 0, 1, 1),
    p(1, 0, -0.5, -1, 0, 0, 1, 1),
    p(2, 0, 0, -1, 0, 0, 1, 1),
    p(3, 0, 0.5, -1, 0, 0, 1, 1),
    p(4, 0, 1, -1, 0, 0, 1, 1),
    p(0, 1, -1, -0.5, 0, 0, 1, 1),
    p(1, 1, -0.5, -0.5, 0, 0, 1, 1),
    p(2, 1, -0.0052029684413368305, -0.6131420587090777, 0, 0, 1, 1),
    p(3, 1, 0.5884227308309977, -0.3990805107556692, 0, 0, 1, 1),
    p(4, 1, 1, -0.5, 0, 0, 1, 1),
    p(0, 2, -1, 0, 0, 0, 1, 1),
    p(1, 2, -0.4210024670505933, -0.11895058380429502, 0, 0, 1, 1),
    p(2, 2, -0.1019613423315412, -0.023812118047224606, 0, -47, 0.629, 0.849),
    p(3, 2, 0.40275125660925437, -0.06345314544600389, 0, 0, 1, 1),
    p(4, 2, 1, 0, 0, 0, 1, 1),
    p(0, 3, -1, 0.5, 0, 0, 1, 1),
    p(1, 3, 0.06801958477287173, 0.5205913248960121, -31, -45, 1, 1),
    p(2, 3, 0.21446469120128908, 0.29331610114301043, 6, -56, 0.566, 1.321),
    p(3, 3, 0.5, 0.5, 0, 0, 1, 1),
    p(4, 3, 1, 0.5, 0, 0, 1, 1),
    p(0, 4, -1, 1, 0, 0, 1, 1),
    p(1, 4, -0.31378372841550195, 1, 0, 0, 1, 1),
    p(2, 4, 0.26153633255328046, 1, 0, 0, 1, 1),
    p(3, 4, 0.5, 1, 0, 0, 1, 1),
    p(4, 4, 1, 1, 0, 0, 1, 1)
  ]),
  preset(4, 4, [
    p(0, 0, -1, -1, 0, 0, 1, 1),
    p(1, 0, -0.33333333333333337, -1, 0, 0, 1, 1),
    p(2, 0, 0.33333333333333326, -1, 0, 0, 1, 1),
    p(3, 0, 1, -1, 0, 0, 1, 1),
    p(0, 1, -1, -0.04495399932657351, 0, 0, 1, 1),
    p(1, 1, -0.24056117520129328, -0.22465999020104, 0, 0, 1, 1),
    p(2, 1, 0.334758885767489, -0.00531297192779423, 0, 0, 1, 1),
    p(3, 1, 0.9989920470678106, -0.3382976020775408, 8, 0, 0.566, 1.792),
    p(0, 2, -1, 0.33333333333333326, 0, 0, 1, 1),
    p(1, 2, -0.3425497314639411, -27501607956947893e-21, 0, 0, 1, 1),
    p(2, 2, 0.3321437945812673, 0.1981776353859399, 0, 0, 1, 1),
    p(3, 2, 1, 0.0766118180296832, 0, 0, 1, 1),
    p(0, 3, -1, 1, 0, 0, 1, 1),
    p(1, 3, -0.33333333333333337, 1, 0, 0, 1, 1),
    p(2, 3, 0.33333333333333326, 1, 0, 0, 1, 1),
    p(3, 3, 1, 1, 0, 0, 1, 1)
  ]),
  preset(4, 4, [
    p(0, 0, -1, -1, 0, 0, 1, 2.075),
    p(1, 0, -0.33333333333333337, -1, 0, 0, 1, 1),
    p(2, 0, 0.33333333333333326, -1, 0, 0, 1, 1),
    p(3, 0, 1, -1, 0, 0, 1, 1),
    p(0, 1, -1, -0.4545779491139603, 0, 0, 1, 1),
    p(1, 1, -0.33333333333333337, -0.33333333333333337, 0, 0, 1, 1),
    p(2, 1, 0.0889403142626457, -0.6025711180694033, -32, 45, 1, 1),
    p(3, 1, 1, -0.33333333333333337, 0, 0, 1, 1),
    p(0, 2, -1, -0.07402408608567845, 1, 0, 1, 0.094),
    p(1, 2, -0.2719422694359541, 0.09775369930903222, 25, -18, 1.321, 0),
    p(2, 2, 0.19877414408395877, 0.4307383294587789, 48, -40, 0.755, 0.975),
    p(3, 2, 1, 0.33333333333333326, -37, 0, 1, 1),
    p(0, 3, -1, 1, 0, 0, 1, 1),
    p(1, 3, -0.33333333333333337, 1, 0, 0, 1, 1),
    p(2, 3, 0.5125850864305672, 1, -20, -18, 0, 1.604),
    p(3, 3, 1, 1, 0, 0, 1, 1)
  ]),
  preset(5, 5, [
    p(0, 0, -1, -1, 0, 0, 1, 1),
    p(1, 0, -0.4501953125, -1, 0, 55, 1, 2.075),
    p(2, 0, 0.1953125, -1, 0, 0, 1, 1),
    p(3, 0, 0.4580078125, -1, 0, -25, 1, 1),
    p(4, 0, 1, -1, 0, 0, 1, 1),
    p(0, 1, -1, -0.2514475377525607, -16, 0, 2.327, 0.943),
    p(1, 1, -0.55859375, -0.6609325945787148, 47, 0, 2.358, 0.377),
    p(2, 1, 0.232421875, -0.5244375756366635, -66, -25, 1.855, 1.164),
    p(3, 1, 0.685546875, -0.3753706470552125, 0, 0, 1, 1),
    p(4, 1, 1, -0.6699125300354287, 0, 0, 1, 1),
    p(0, 2, -1, 0.035910396862284255, 0, 0, 1, 1),
    p(1, 2, -0.4921875, 0.005378616309457018, 90, 23, 1, 1.981),
    p(2, 2, 0.021484375, -0.1365043639066228, 0, 42, 1, 1),
    p(3, 2, 0.4765625, 0.05925822904974043, -30, 0, 1.95, 0.44),
    p(4, 2, 1, 0.251428847823418, 0, 0, 1, 1),
    p(0, 3, -1, 0.6968336464764276, -68, 0, 1, 0.786),
    p(1, 3, -0.6904296875, 0.5890744209958608, -68, 0, 1, 1),
    p(2, 3, 0.1845703125, 0.3879238667654693, 61, 0, 1, 1),
    p(3, 3, 0.60546875, 0.4633553246018661, -47, -59, 0.849, 1.73),
    p(4, 3, 1, 0.6214021886400309, -33, 0, 0.377, 1.604),
    p(0, 4, -1, 1, 0, 0, 1, 1),
    p(1, 4, -0.5, 1, 0, -73, 1, 1),
    p(2, 4, -0.3271484375, 1, 0, -24, 0.314, 2.704),
    p(3, 4, 0.5, 1, 0, 0, 1, 1),
    p(4, 4, 1, 1, 0, 0, 1, 1)
  ]),
  preset(5, 5, [
    p(0, 0, -1, -1),
    p(1, 0, -0.6393, -1, 0, 0, 1, 2.3884),
    p(2, 0, 0, -1),
    p(3, 0, 0.5, -1),
    p(4, 0, 1, -1),
    p(0, 1, -1, -0.2301),
    p(1, 1, -0.6934, -0.331, 0, -0.7188, 1, 1.063),
    p(2, 1, -82e-4, -0.6814, -0.2583, 0, 1.0964, 1),
    p(3, 1, 0.5836, -0.531, 0.7029, 0, 1.5466, 1),
    p(4, 1, 1, -0.6407),
    p(0, 2, -1, 0.2973, 0, 0, 1.8352, 1),
    p(1, 2, -0.4082, 0.0602),
    p(2, 2, -0.1803, -0.3646, -0.2998, 0, 1.1513, 1),
    p(3, 2, 0.477, -0.1027, 0.8903, -0.1882, 1.0807, 0.8551),
    p(4, 2, 1, -0.2973),
    p(0, 3, -1, 0.7628, 0, 0, 2.3868, 1),
    p(1, 3, -0.2525, 0.4814, -0.8406, -1.6199, 1.4093, 1.2215),
    p(2, 3, 0.3607, 0.2814, -1.0713, -0.0529, 1.0025, 0.7611),
    p(3, 3, 0.4885, 0.623, 0, 0.8184, 1, 1.2876),
    p(4, 3, 1, 0.5),
    p(0, 4, -1, 1),
    p(1, 4, -0.4033, 1),
    p(2, 4, 0.2672, 1),
    p(3, 4, 0.5967, 1),
    p(4, 4, 1, 1)
  ]),
  preset(5, 5, [
    p(0, 0, -1, -1),
    p(1, 0, -0.2197, -1),
    p(2, 0, 0.0197, -1),
    p(3, 0, 0.8033, -1),
    p(4, 0, 1, -1),
    p(0, 1, -1, -0.5451),
    p(1, 1, -0.4885, -0.4035, -1.0246, -0.2268, 1.1936, 0.8005),
    p(2, 1, -0.1213, -0.2867, 0, -0.6981, 1, 0.809),
    p(3, 1, 0.3246, -0.5628, 0, -1.2188, 1, 1.044),
    p(4, 1, 1, -0.3292),
    p(0, 2, -1, 0.1416),
    p(1, 2, -0.341, -0.0142, 0, -0.4004, 1, 1.1293),
    p(2, 2, -0.0393, -0.023, 0.2915, -0.373, 1.044, 0.9879),
    p(3, 2, 0.3148, -0.0673, -0.7853, -0.8962, 1.4709, 1.0247),
    p(4, 2, 1, 0.1912),
    p(0, 3, -1, 0.5),
    p(1, 3, -0.2689, 0.2743, 0.3404, -0.5248, 1.0184, 0.4391),
    p(2, 3, 0.0721, 0.269, 0.5302, 0.1244, 0.6723, 0.3225),
    p(3, 3, 0.4148, 0.3894, -0.6977, -0.6783, 0.8094, 0.9247),
    p(4, 3, 1, 0.446),
    p(0, 4, -1, 1),
    p(1, 4, -0.7311, 1),
    p(2, 4, 0.323, 1),
    p(3, 4, 0.6393, 1),
    p(4, 4, 1, 1)
  ])
];
var H = Mat4.fromValues(2, -2, 1, 1, -3, 3, -2, -1, 0, 0, 1, 0, 1, 0, 0, 0);
var H_T = Mat4.clone(H).transpose();
var TAU = Math.PI * 2;
var DEFAULT_OKLAB_COLORS = new Float32Array([
  [
    0.13,
    0.13,
    0.15
  ],
  [
    0.1,
    0.1,
    0.12
  ],
  [
    0.17,
    0.17,
    0.19
  ],
  [
    0.11,
    0.11,
    0.13
  ]
].flatMap(srgbToOkLab));
var toD = (ms) => ms;
var toM = (ms) => ms;
var toNum = (t) => t;
var Duration = {
  ZERO: toD(0),
  fromMillis: (ms) => toD(ms),
  fromSecs: (s) => toD(s * 1e3),
  asMillis: (d) => toNum(d),
  asSecsF64: (d) => toNum(d) / 1e3,
  add: (a, b) => toD(toNum(a) + toNum(b)),
  sub: (a, b) => toD(toNum(a) - toNum(b)),
  saturatingSub: (a, b) => toD(Math.max(0, toNum(a) - toNum(b))),
  mulF64: (d, factor) => toD(toNum(d) * factor),
  divDuration: (a, b) => toNum(a) / toNum(b),
  min: (a, b) => a < b ? a : b,
  max: (a, b) => a > b ? a : b,
  clampPositive: (d) => toD(Math.max(0, toNum(d))),
  isZero: (d) => toNum(d) === 0,
  isFinite: (d) => Number.isFinite(toNum(d))
};
var MediaTime = {
  ZERO: toM(0),
  fromMillis: (ms) => toM(ms),
  asMillis: (t) => toNum(t),
  since: (a, b) => toD(toNum(a) - toNum(b)),
  saturatingSince: (a, b) => toD(Math.max(0, toNum(a) - toNum(b))),
  add: (t, d) => toM(toNum(t) + toNum(d)),
  sub: (t, d) => toM(toNum(t) - toNum(d)),
  min: (a, b) => a < b ? a : b,
  max: (a, b) => a > b ? a : b,
  cmp: (a, b) => toNum(a) - toNum(b),
  round: (t) => toM(Math.round(toNum(t)))
};
var MaskObsceneWordsMode = {
  /** 禁用任何不雅用语掩码 */
  Disabled: "",
  /** 完全掩码所有不雅用语 */
  FullMask: "full-mask",
  /** 保留首尾字符，屏蔽中间字符 */
  PartialMask: "partial-mask"
};
var LyricLineRenderMode = {
  SOLID: 0,
  GRADIENT: 1
};
var LayoutAlignAnchor = {
  Top: "top",
  Center: "center",
  Bottom: "bottom"
};
var LayoutReason = {
  /** 正常播放时间推进 */
  PlaybackTick: "playback-tick",
  /** 容器或窗口尺寸调整 */
  Resize: "resize",
  /** 用户交互挂起开始（触摸/滚轮触发） */
  InteractionStart: "interaction-start",
  /** 连续高频滚动（手指触摸滑动或松手后的 RAF 惯性滑动） */
  ContinuousScroll: "continuous-scroll",
  /** 离散单步滚动（鼠标滚轮单次滚动） */
  DiscreteScroll: "discrete-scroll",
  /** 跳转播放进度 */
  Seek: "seek",
  /** 重新构建歌词视图 */
  RebuildView: "rebuild-view",
  /** 视图结构或样式配置改变 */
  ConfigChange: "config-change"
};
var LayoutReasonStrategyMap = {
  [LayoutReason.PlaybackTick]: {
    disableStagger: false,
    resetInterlude: false,
    snapPosY: false
  },
  [LayoutReason.ContinuousScroll]: {
    disableStagger: true,
    resetInterlude: false,
    snapPosY: true
  },
  [LayoutReason.DiscreteScroll]: {
    disableStagger: true,
    resetInterlude: false,
    snapPosY: false
  },
  [LayoutReason.InteractionStart]: {
    disableStagger: true,
    resetInterlude: false,
    snapPosY: false
  },
  [LayoutReason.Seek]: {
    disableStagger: true,
    resetInterlude: true,
    snapPosY: false
  },
  [LayoutReason.RebuildView]: {
    disableStagger: true,
    resetInterlude: true,
    snapPosY: false
  },
  [LayoutReason.Resize]: {
    disableStagger: true,
    resetInterlude: false,
    snapPosY: false
  },
  [LayoutReason.ConfigChange]: {
    disableStagger: true,
    resetInterlude: false,
    snapPosY: false
  }
};
var MAX_FRAME_DELTA = Duration.fromMillis(100);
var lyric_player_module_default = {
  "active": "FmKaba_active",
  "bgWrapper": "FmKaba_bgWrapper",
  "bgWrapperActive": "FmKaba_bgWrapperActive",
  "bgWrapperHidden": "FmKaba_bgWrapperHidden",
  "bgWrapperTop": "FmKaba_bgWrapperTop",
  "bottomLine": "FmKaba_bottomLine",
  "bottomLineWrapper": "FmKaba_bottomLineWrapper",
  "disableSpring": "FmKaba_disableSpring",
  "emphasize": "FmKaba_emphasize",
  "emphasizeWrapper": "FmKaba_emphasizeWrapper",
  "gradientMask": "FmKaba_gradientMask",
  "hasDuetLine": "FmKaba_hasDuetLine",
  "interludeDots": "FmKaba_interludeDots",
  "isDuetWrapper": "FmKaba_isDuetWrapper",
  "lyricBgLine": "FmKaba_lyricBgLine",
  "lyricDuetLine": "FmKaba_lyricDuetLine",
  "lyricLine": "FmKaba_lyricLine",
  "lyricLineWrapper": "FmKaba_lyricLineWrapper",
  "lyricMainLine": "FmKaba_lyricMainLine",
  "lyricMainLineBright": "FmKaba_lyricMainLineBright",
  "lyricMainLineDim": "FmKaba_lyricMainLineDim",
  "lyricSubLine": "FmKaba_lyricSubLine",
  "playing": "FmKaba_playing",
  "romanWord": "FmKaba_romanWord",
  "rubyBaseWord": "FmKaba_rubyBaseWord",
  "rubyWord": "FmKaba_rubyWord",
  "tmpDisableTransition": "FmKaba_tmpDisableTransition",
  "wordBody": "FmKaba_wordBody",
  "wordWithRuby": "FmKaba_wordWithRuby"
};
var DEFAULT_OPTIMIZE_OPTIONS = {
  normalizeSpaces: true,
  resetLineTimestamps: true,
  syncMainAndBackgroundLines: true,
  cleanUnintentionalOverlaps: true,
  tryAdvanceStartTime: true
};
function normalizeSpaces(lines) {
  for (const line of lines) for (const word of line.words) word.word = word.word.replace(/\s+/g, " ");
}
function resetLineTimestamps(lines) {
  for (const line of lines) if (line.words.length === 1 && line.words[0].startTime === 0 && line.words[0].endTime === 0 && (line.startTime !== 0 || line.endTime !== 0)) {
    line.words[0].startTime = line.startTime;
    line.words[0].endTime = line.endTime;
  } else if (line.words.length > 0) {
    const firstWord = line.words[0];
    const lastWord = line.words[line.words.length - 1];
    line.startTime = firstWord.startTime;
    line.endTime = lastWord.endTime;
  }
}
function convertExcessiveBackgroundLines(lines) {
  let consecutiveBgCount = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.isBG) {
      consecutiveBgCount++;
      if (i === 0 || consecutiveBgCount > 1) line.isBG = false;
    } else consecutiveBgCount = 0;
  }
}
function syncMainAndBackgroundLines(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (line.isBG) continue;
    const nextLine = lines[i + 1];
    if (nextLine?.isBG) {
      const allWords = [...line.words, ...nextLine.words].filter((w) => w.word.trim().length > 0);
      const finalStart = Math.min(line.startTime, nextLine.startTime, ...allWords.map((w) => w.startTime));
      const finalEnd = Math.max(line.endTime, nextLine.endTime, ...allWords.map((w) => w.endTime));
      line.startTime = finalStart;
      line.endTime = finalEnd;
      nextLine.startTime = finalStart;
      nextLine.endTime = finalEnd;
    }
  }
}
function sortLyricLines(lines) {
  const groups = [];
  for (let i = 0; i < lines.length; i++) {
    const mainLine = lines[i];
    const groupLines = [mainLine];
    if (!mainLine.isBG && lines[i + 1]?.isBG) groupLines.push(lines[++i]);
    groups.push({
      lines: groupLines,
      startTime: mainLine.startTime,
      originalIndex: groups.length
    });
  }
  groups.sort((a, b) => {
    return a.startTime - b.startTime || a.originalIndex - b.originalIndex;
  });
  let lineIndex = 0;
  for (const group of groups) for (const line of group.lines) lines[lineIndex++] = line;
}
function cleanUnintentionalOverlaps(lines, syncBackgroundLines) {
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i];
    if (line.isBG) continue;
    for (let j = i + 1; j < lines.length; j++) {
      const nextLine = lines[j];
      if (nextLine.isBG) continue;
      const overlap = line.endTime - nextLine.startTime;
      if (overlap <= 0) break;
      const percentageThreshold = (nextLine.endTime - nextLine.startTime) * 0.1;
      if (!(overlap >= 500 || overlap > 100 && overlap > percentageThreshold)) {
        line.endTime = nextLine.startTime;
        const attachedBgLine = lines[i + 1];
        if (syncBackgroundLines && attachedBgLine?.isBG) attachedBgLine.endTime = nextLine.startTime;
        break;
      }
    }
  }
}
function tryAdvanceStartTime(lines, syncBackgroundLines) {
  const defaultAdvanceAmount = 600;
  const fallbackAdvanceAmount = 400;
  const fallbackAdvanceRatio = 0.7;
  let prevLineStartTime = 0;
  let prevLineEndTime = 0;
  let prevMainGroupStartTime = 0;
  let prevMainGroupEndTime = 0;
  let hasPrevLine = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.isBG) continue;
    const originalStartTime = line.startTime;
    const originalEndTime = line.endTime;
    let targetAdvanceAmount = 0;
    let safeBoundary = 0;
    if (hasPrevLine) {
      if (originalStartTime >= prevLineEndTime) {
        targetAdvanceAmount = defaultAdvanceAmount;
        safeBoundary = prevMainGroupEndTime;
      } else {
        const overlapDuration = prevLineEndTime - originalStartTime;
        if (overlapDuration < fallbackAdvanceAmount) targetAdvanceAmount = overlapDuration * fallbackAdvanceRatio;
        else targetAdvanceAmount = fallbackAdvanceAmount;
        safeBoundary = prevLineStartTime;
      }
    } else {
      targetAdvanceAmount = defaultAdvanceAmount;
      safeBoundary = 0;
    }
    const targetTime = line.startTime - targetAdvanceAmount;
    const newStartTime = Math.max(safeBoundary, targetTime);
    if (newStartTime < line.startTime) line.startTime = newStartTime;
    const nextLine = lines[i + 1];
    if (syncBackgroundLines && nextLine?.isBG) nextLine.startTime = line.startTime;
    if (hasPrevLine) {
      if (originalStartTime < prevMainGroupEndTime && originalEndTime > prevMainGroupStartTime) {
        prevMainGroupStartTime = Math.min(prevMainGroupStartTime, originalStartTime);
        prevMainGroupEndTime = Math.max(prevMainGroupEndTime, originalEndTime);
      } else {
        prevMainGroupStartTime = originalStartTime;
        prevMainGroupEndTime = originalEndTime;
      }
    } else {
      prevMainGroupStartTime = originalStartTime;
      prevMainGroupEndTime = originalEndTime;
    }
    prevLineStartTime = line.startTime;
    prevLineEndTime = originalEndTime;
    hasPrevLine = true;
  }
}
function areOptimizeOptionsEqual(a = {}, b = {}) {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) if (a[key] !== b[key]) return false;
  return true;
}
function optimizeLyricLines(lines, options) {
  const config = {
    ...DEFAULT_OPTIMIZE_OPTIONS,
    ...options
  };
  const syncBackgroundLines = config.syncMainAndBackgroundLines ?? true;
  if (config.normalizeSpaces) normalizeSpaces(lines);
  if (config.resetLineTimestamps) resetLineTimestamps(lines);
  convertExcessiveBackgroundLines(lines);
  if (syncBackgroundLines) syncMainAndBackgroundLines(lines);
  sortLyricLines(lines);
  if (config.cleanUnintentionalOverlaps) cleanUnintentionalOverlaps(lines, syncBackgroundLines);
  if (config.tryAdvanceStartTime) tryAdvanceStartTime(lines, syncBackgroundLines);
}
var FocusController = class {
  target = {
    type: "line",
    index: 0
  };
  /**
  * 推导本帧的对齐焦点，并将其记录为新的冻结目标
  * @param snapshot 当前帧的时间线快照
  * @param lineCount 当前歌词行总数
  * @param flags 播放器的交互状态
  */
  resolve(snapshot, lineCount, flags) {
    const nextTarget = flags.isAutoAlignSuspended ? this.resolveSuspendedTarget(snapshot, lineCount, flags) : this.resolveActiveTarget(snapshot, lineCount, flags);
    this.target = nextTarget;
    return nextTarget;
  }
  /**
  * 用户滚动挂起期间的焦点解析（维持上一帧目标或在间奏结束/不可用时顺延）
  */
  resolveSuspendedTarget(snapshot, lineCount, flags) {
    const target = this.target;
    switch (target.type) {
      case "line":
        return {
          type: "line",
          index: this.clampLineIndex(target.index, lineCount)
        };
      case "interlude":
        if (!(snapshot.isFocusOnInterlude && !!snapshot.activeInterlude && flags.canDisplayInterlude)) return {
          type: "line",
          index: this.clampLineIndex(target.anchorIndex + 1, lineCount)
        };
        return target;
      case "bottom":
        return target;
    }
  }
  /**
  * 正常播放状态下的自动焦点解析
  */
  resolveActiveTarget(snapshot, lineCount, flags) {
    if (snapshot.isFocusOnInterlude && snapshot.activeInterlude) {
      if (!flags.canDisplayInterlude) return {
        type: "line",
        index: this.clampLineIndex(snapshot.activeInterlude.anchorLineIndex + 1, lineCount)
      };
      return {
        type: "interlude",
        anchorIndex: snapshot.activeInterlude.anchorLineIndex
      };
    }
    if (snapshot.isEndOfSong) {
      if (flags.hasBottomContent) return { type: "bottom" };
      return {
        type: "line",
        index: this.clampLineIndex(lineCount - 1, lineCount)
      };
    }
    return {
      type: "line",
      index: this.clampLineIndex(snapshot.scrollToIndex, lineCount)
    };
  }
  /**
  * 将歌词行索引钳制到当前歌词范围内
  */
  clampLineIndex(index, lineCount) {
    if (lineCount <= 0) return 0;
    return Math.min(Math.max(0, index), lineCount - 1);
  }
  /**
  * 重置焦点至首行
  *
  * 一般在载入新歌词、重建歌词视图时调用
  */
  reset() {
    this.target = {
      type: "line",
      index: 0
    };
  }
};
var LayoutCalculator = class {
  /**
  * 前缀和缓存
  *
  * 长度为歌词行数 + 1
  *
  * prefixSums[i] 存储的是第 0 行到第 i-1 行的总高度，不包含间奏点
  */
  prefixSums = /* @__PURE__ */ new Float64Array(0);
  heights = /* @__PURE__ */ new Float64Array(0);
  /**
  * 使用 Uint8Array 作为掩码，1 表示该行经历了真实测量，0 表示该行在使用 fallback 高度
  */
  isMeasured = /* @__PURE__ */ new Uint8Array(0);
  /**
  * 渲染指令对象池
  *
  * 长度永远只会增加不会减少，避免 GC
  */
  instructionPool = [];
  isPrefixSumDirty = true;
  resolvedMetrics = {
    isValid: false,
    focalTopY: 0,
    anchorOffset: 0,
    interludeTotalHeight: 0,
    activeInterludeAnchor: void 0
  };
  /**
  * 全局唯一复用的返回结果实例
  */
  layoutResult = {
    lineCount: 0,
    lineInstructions: this.instructionPool,
    bottomLineY: 0,
    isBottomLineInViewport: false,
    hasInterlude: false,
    interludeY: 0
  };
  /**
  * 缓存的歌词行数
  */
  lyricCount = 0;
  /**
  * 缓存的所有歌词总高度
  */
  totalLyricHeight = 0;
  /**
  * 初始化排版空间结构与高度缓存
  *
  * 在加载新歌词时调用
  *
  * @param count 歌词总行数
  * @param defaultHeight 尚未渲染/测量的行的默认回退高度
  */
  initHeights(count, defaultHeight) {
    this.lyricCount = count;
    this.resetLayoutResult();
    if (this.prefixSums.length < count + 1) {
      this.prefixSums = new Float64Array(count + 1);
      this.heights = new Float64Array(count);
      this.isMeasured = new Uint8Array(count);
    } else this.prefixSums.fill(0);
    for (let i = 0; i < count; i++) {
      this.heights[i] = defaultHeight;
      this.isMeasured[i] = 0;
    }
    this.isPrefixSumDirty = true;
    const currentPoolSize = this.instructionPool.length;
    if (count > currentPoolSize) for (let i = currentPoolSize; i < count; i++) this.instructionPool.push({
      y: 0,
      height: 0,
      isInViewport: false
    });
  }
  /**
  * 获取指定索引歌词行的计算高度
  * @remarks 可能为测量值或估算值
  * @param index 歌词行索引
  */
  getLineHeight(index) {
    if (index < 0 || index >= this.lyricCount) return 0;
    this.ensurePrefixSums();
    return this.prefixSums[index + 1] - this.prefixSums[index];
  }
  /**
  * 设置单行歌词的真实测量高度
  * @param index 歌词行索引
  * @param height 真实测量的高度
  */
  setLineHeight(index, height) {
    if (index < 0 || index >= this.lyricCount) return;
    if (this.heights[index] !== height || this.isMeasured[index] === 0) {
      this.heights[index] = height;
      this.isMeasured[index] = 1;
      this.isPrefixSumDirty = true;
    }
  }
  /**
  * 批量更新所有未测量行的回退高度
  *
  * 仅在容器 Resize 等会导致回退基准（如 containerHeight / 5）发生变化时调用。
  * 已被真实测量的行不受影响。
  *
  * @param defaultHeight 新的默认回退高度
  */
  updateUnmeasuredHeights(defaultHeight) {
    let changed = false;
    for (let i = 0; i < this.lyricCount; i++) if (this.isMeasured[i] === 0 && this.heights[i] !== defaultHeight) {
      this.heights[i] = defaultHeight;
      changed = true;
    }
    if (changed) this.isPrefixSumDirty = true;
  }
  /**
  * 解析焦点度量并计算物理滚动边界
  *
  * 返回滚动安全闭区间 `{ min, max }` 以及此帧的生命周期会话句柄 {@link LayoutFrameSession}
  * 供后续使用 `ScrollInteractionEngine.updateBoundary` 钳制 `scrollOffset` 后传给 {@link commit}
  *
  * @param ctx 动态帧上下文，包含当前容器尺寸、焦点目标与底栏高度
  * @param config 布局静态配置，包含对齐锚点、相对位置与 Overscan 容差
  */
  beginFrame(ctx, config) {
    this.ensurePrefixSums();
    const metrics = this.resolveLayoutMetrics(ctx, config);
    const session = {
      ...metrics,
      containerHeight: ctx.containerHeight,
      alignPosition: config.alignPosition,
      overscanPx: config.overscanPx,
      bottomLineHeight: ctx.bottomLineHeight
    };
    if (!metrics.isValid) return {
      bounds: {
        min: 0,
        max: 0
      },
      session
    };
    const { focalTopY, anchorOffset, interludeTotalHeight, activeInterludeAnchor } = metrics;
    const minOffset = Math.min(0, -focalTopY);
    const basePosWithoutScroll = -focalTopY + ctx.containerHeight * config.alignPosition - anchorOffset;
    let totalContentHeight = this.totalLyricHeight;
    if (activeInterludeAnchor !== void 0) totalContentHeight += interludeTotalHeight;
    const rawMaxOffset = basePosWithoutScroll + totalContentHeight - ctx.containerHeight / 2;
    return {
      bounds: {
        min: minOffset,
        max: Math.max(0, rawMaxOffset)
      },
      session
    };
  }
  /**
  * 基于已钳制的 `scrollOffset` 和第一阶段的 {@link LayoutFrameSession} 提交排版并生成指令
  *
  * @param session 由 {@link beginFrame} 生成的单帧排版会话
  * @param scrollOffset 经过边界钳制后的安全滚动偏移量
  *
  * @returns 复用的排版结果实例 {@link LayoutResult}
  */
  commit(session, scrollOffset) {
    this.ensurePrefixSums();
    if (!session.isValid) return this.resetLayoutResult();
    this.layoutResult.lineCount = this.lyricCount;
    const { focalTopY, anchorOffset, interludeTotalHeight, activeInterludeAnchor, containerHeight, alignPosition, overscanPx, bottomLineHeight } = session;
    const viewportStartY = containerHeight * alignPosition - anchorOffset - scrollOffset - focalTopY;
    const motionBuffer = containerHeight * 0.4;
    const viewportTopBound = -overscanPx - motionBuffer;
    const viewportBottomBound = containerHeight + overscanPx + motionBuffer;
    for (let i = 0; i < this.lyricCount; i++) {
      const instruction = this.instructionPool[i];
      let lineY = viewportStartY + this.prefixSums[i];
      const lineH = this.prefixSums[i + 1] - this.prefixSums[i];
      if (activeInterludeAnchor !== void 0 && i > activeInterludeAnchor) lineY += interludeTotalHeight;
      instruction.y = lineY;
      instruction.height = lineH;
      instruction.isInViewport = lineY <= viewportBottomBound && lineY + lineH >= viewportTopBound;
    }
    if (activeInterludeAnchor !== void 0) {
      this.layoutResult.hasInterlude = true;
      this.layoutResult.interludeY = viewportStartY + this.prefixSums[activeInterludeAnchor + 1];
    } else {
      this.layoutResult.hasInterlude = false;
      this.layoutResult.interludeY = 0;
    }
    let bottomY = viewportStartY + this.totalLyricHeight;
    if (activeInterludeAnchor !== void 0) bottomY += interludeTotalHeight;
    this.layoutResult.bottomLineY = bottomY;
    this.layoutResult.isBottomLineInViewport = bottomY <= viewportBottomBound && bottomY + bottomLineHeight >= viewportTopBound;
    return this.layoutResult;
  }
  /**
  * 解析当前排版帧所对应的间奏点挂载锚点行索引
  *
  * @param interlude 当前时间线处于激活状态的间奏点信息
  * @param focalTarget 当前帧对齐的物理焦点
  */
  static resolveInterludeAnchorIndex(interlude, focalTarget) {
    if (interlude) return interlude.anchorLineIndex;
    if (focalTarget.type === "interlude") return focalTarget.anchorIndex;
  }
  /**
  * 如果高度发生过改变，则重新计算前缀和
  */
  ensurePrefixSums() {
    if (!this.isPrefixSumDirty) return;
    let sum = 0;
    this.prefixSums[0] = 0;
    for (let i = 0; i < this.lyricCount; i++) {
      sum += this.heights[i];
      this.prefixSums[i + 1] = sum;
    }
    this.totalLyricHeight = sum;
    this.isPrefixSumDirty = false;
  }
  /**
  * 公共的焦点度量与范围校验逻辑
  */
  resolveLayoutMetrics(ctx, config) {
    const interludeTotalHeight = ctx.interlude?.totalHeight ?? 0;
    const activeInterludeAnchor = ctx.interlude?.anchorIndex;
    this.resolvedMetrics.interludeTotalHeight = interludeTotalHeight;
    this.resolvedMetrics.activeInterludeAnchor = activeInterludeAnchor;
    if (this.lyricCount === 0 || ctx.target.type === "line" && (ctx.target.index < 0 || ctx.target.index >= this.lyricCount) || ctx.target.type === "interlude" && (ctx.target.anchorIndex < -1 || ctx.target.anchorIndex >= this.lyricCount - 1)) {
      this.resolvedMetrics.isValid = false;
      this.resolvedMetrics.focalTopY = 0;
      this.resolvedMetrics.anchorOffset = 0;
      return this.resolvedMetrics;
    }
    this.updateFocalMetrics(ctx.target, interludeTotalHeight, activeInterludeAnchor, ctx.bottomLineHeight, config);
    this.resolvedMetrics.isValid = true;
    return this.resolvedMetrics;
  }
  /**
  * 测量对齐目标的几何信息
  */
  updateFocalMetrics(target, interludeTotalHeight, activeInterludeAnchor, bottomLineHeight, config) {
    let focalTopY = 0;
    let targetHeight = 0;
    if (target.type === "line") {
      focalTopY = this.prefixSums[target.index];
      if (activeInterludeAnchor !== void 0 && target.index > activeInterludeAnchor) focalTopY += interludeTotalHeight;
      targetHeight = this.prefixSums[target.index + 1] - this.prefixSums[target.index];
    } else if (target.type === "interlude") {
      focalTopY = this.prefixSums[target.anchorIndex + 1];
      targetHeight = interludeTotalHeight;
    } else if (target.type === "bottom") {
      focalTopY = this.totalLyricHeight;
      if (activeInterludeAnchor !== void 0) focalTopY += interludeTotalHeight;
      targetHeight = bottomLineHeight;
    }
    this.resolvedMetrics.focalTopY = focalTopY;
    this.resolvedMetrics.anchorOffset = this.calculateAnchorOffset(config.alignAnchor, targetHeight);
  }
  /**
  * 根据锚点与目标高度计算内部相对偏移
  */
  calculateAnchorOffset(alignAnchor, targetHeight) {
    if (targetHeight <= 0) return 0;
    switch (alignAnchor) {
      case LayoutAlignAnchor.Top:
        return 0;
      case LayoutAlignAnchor.Center:
        return targetHeight / 2;
      case LayoutAlignAnchor.Bottom:
        return targetHeight;
    }
    return alignAnchor;
  }
  /**
  * 重置排版结果为安全干净的状态（全部不可见/无底栏）
  */
  resetLayoutResult() {
    this.layoutResult.lineCount = 0;
    this.layoutResult.hasInterlude = false;
    this.layoutResult.interludeY = 0;
    this.layoutResult.bottomLineY = 0;
    this.layoutResult.isBottomLineInViewport = false;
    for (let i = 0; i < this.instructionPool.length; i++) {
      this.instructionPool[i].isInViewport = false;
      this.instructionPool[i].y = 0;
      this.instructionPool[i].height = 0;
    }
    return this.layoutResult;
  }
};
function formatValue(value) {
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}
function assertTimestamp(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new TypeError(`Invalid lyric timestamp at ${path}: ${formatValue(value)}`);
}
function assertTimestampRange(value, path) {
  const startTime = value.startTime;
  const endTime = value.endTime;
  assertTimestamp(startTime, `${path}.startTime`);
  assertTimestamp(endTime, `${path}.endTime`);
  if (startTime > endTime) throw new RangeError(`Invalid lyric timestamp range at ${path}: startTime ${startTime} is greater than endTime ${endTime}`);
}
function assertValidLyricTimestamps(lines) {
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const linePath = `lines[${lineIndex}]`;
    assertTimestampRange(line, linePath);
    for (let wordIndex = 0; wordIndex < line.words.length; wordIndex++) {
      const word = line.words[wordIndex];
      const wordPath = `${linePath}.words[${wordIndex}]`;
      assertTimestampRange(word, wordPath);
      if (word.ruby) for (let rubyIndex = 0; rubyIndex < word.ruby.length; rubyIndex++) assertTimestampRange(word.ruby[rubyIndex], `${wordPath}.ruby[${rubyIndex}]`);
    }
  }
}
var LyricDataManager = class {
  /**
  * 原始的歌词行数组
  */
  rawLines = [];
  /**
  * 经过处理后的歌词行数组
  */
  processedLines = [];
  /**
  * 当前处理好的 processedLines 是否已经失效
  */
  isDirty = true;
  optimizeOpts = {};
  maskMode = MaskObsceneWordsMode.Disabled;
  maskChar = "*";
  isNonDynamic = false;
  hasDuetLine = false;
  setOriginalLines(lines) {
    assertValidLyricTimestamps(lines);
    this.rawLines = esm_default(lines);
    this.isDirty = true;
  }
  setConfig(config) {
    if (config.optimizeOptions) this.optimizeOpts = {
      ...this.optimizeOpts,
      ...config.optimizeOptions
    };
    this.maskMode = config.maskMode ?? this.maskMode;
    this.maskChar = config.maskChar?.charAt(0) ?? this.maskChar;
    this.isDirty = true;
  }
  /**
  * 获取用户设置的原始歌词行数组，未经过优化和掩码
  * @returns 原始歌词行数组
  */
  getRawLines() {
    return this.rawLines;
  }
  /**
  * 获取对原始歌词行数组处理过的的歌词行数组
  * @returns 经过处理的歌词行数组
  */
  getProcessedLines() {
    this.ensurePipeline();
    return this.processedLines;
  }
  /**
  * 歌词是否为非动态歌词，又称为逐行歌词
  */
  getIsNonDynamic() {
    this.ensurePipeline();
    return this.isNonDynamic;
  }
  /**
  * 歌词是否包含对唱歌词
  */
  getHasDuetLine() {
    this.ensurePipeline();
    return this.hasDuetLine;
  }
  getOptimizeOptions() {
    return this.optimizeOpts;
  }
  getMaskMode() {
    return this.maskMode;
  }
  getMaskChar() {
    return this.maskChar;
  }
  ensurePipeline() {
    if (!this.isDirty) return;
    this.processPipeline();
    this.isDirty = false;
  }
  processPipeline() {
    this.processedLines = esm_default(this.rawLines);
    optimizeLyricLines(this.processedLines, this.optimizeOpts);
    let checkNonDynamic = true;
    let checkDuet = false;
    for (const line of this.processedLines) {
      if (line.words.length > 1) checkNonDynamic = false;
      if (line.isDuet) checkDuet = true;
      for (const word of line.words) this.applyMask(word);
    }
    this.isNonDynamic = checkNonDynamic && this.processedLines.length > 0;
    this.hasDuetLine = checkDuet;
  }
  applyMask(word) {
    if (!word.obscene || this.maskMode === MaskObsceneWordsMode.Disabled) return;
    const text = word.word;
    const maskChar = this.maskChar;
    if (this.maskMode === MaskObsceneWordsMode.FullMask) word.word = text.replace(/\S/g, maskChar);
    else if (this.maskMode === MaskObsceneWordsMode.PartialMask) {
      const trimmed = text.trim();
      if (trimmed.length <= 2) word.word = text.replace(/\S/g, maskChar);
      else {
        const startPos = text.indexOf(trimmed);
        const endPos = startPos + trimmed.length - 1;
        word.word = text.slice(0, startPos + 1) + text.slice(startPos + 1, endPos).replace(/\S/g, maskChar) + text.slice(endPos);
      }
    }
  }
};
var AUTO_ALIGN_RESUME_DELAY_MS = 500;
var WHEEL_IDLE_TIMEOUT_MS = 150;
var BASE_FRAME_DURATION = Duration.fromMillis(1e3 / 60);
var MAX_INERTIA_FRAME_DELTA_MS = 100;
var ScrollInteractionEngine = class {
  container;
  hooks;
  offset = 0;
  minOffset = 0;
  maxOffset = 0;
  touchState = {
    startY: 0,
    startX: 0,
    lastY: 0,
    startOffset: 0,
    speed: 0,
    lastTimestamp: 0,
    /**
    * 是否已经突破 10px 意图阈值
    */
    isIntentConfirmed: false
  };
  /**
  * 记录 Touch 开始时被打断的既有状态
  */
  interruptedState = {
    hadInertia: false,
    hadTimer: false,
    wasInteracting: false
  };
  inertiaRafId = 0;
  scrollEndTime;
  isInteracting = false;
  wheelEndTimeoutId = 0;
  abortController = new AbortController();
  constructor(container, hooks) {
    this.container = container;
    this.hooks = hooks;
    const signal = this.abortController.signal;
    this.container.addEventListener("touchstart", this.onTouchStart, {
      passive: false,
      signal
    });
    this.container.addEventListener("touchmove", this.onTouchMove, {
      passive: false,
      signal
    });
    this.container.addEventListener("touchend", this.onTouchEnd, {
      passive: false,
      signal
    });
    this.container.addEventListener("touchcancel", this.onTouchCancel, {
      passive: false,
      signal
    });
    this.container.addEventListener("wheel", this.onWheel, {
      passive: false,
      signal
    });
  }
  startInteraction(type) {
    this.scrollEndTime = void 0;
    if (!this.isInteracting) {
      this.isInteracting = true;
      this.hooks.onInteractionStart(type);
    }
  }
  endInteraction() {
    this.isInteracting = false;
    this.clearTimers();
    this.scrollEndTime = performance.now();
  }
  onTouchStart = (evt) => {
    if (evt.touches.length > 1) {
      const touch2 = evt.touches[0];
      const state2 = this.touchState;
      state2.startY = touch2.screenY;
      state2.startX = touch2.screenX;
      state2.lastY = touch2.screenY;
      state2.startOffset = this.offset;
      state2.lastTimestamp = performance.now();
      state2.speed = 0;
      return;
    }
    this.interruptedState.hadInertia = this.inertiaRafId !== 0;
    this.interruptedState.hadTimer = this.wheelEndTimeoutId !== 0;
    this.interruptedState.wasInteracting = this.isInteracting;
    this.clearTimers();
    const touch = evt.touches[0];
    const state = this.touchState;
    state.startY = touch.screenY;
    state.startX = touch.screenX;
    state.lastY = touch.screenY;
    state.startOffset = this.offset;
    state.lastTimestamp = performance.now();
    state.speed = 0;
    state.isIntentConfirmed = false;
  };
  onTouchMove = (evt) => {
    const touch = evt.touches[0];
    const state = this.touchState;
    const deltaY = touch.screenY - state.startY;
    const deltaX = touch.screenX - state.startX;
    if (!state.isIntentConfirmed) {
      if (Math.abs(deltaY) > 10 || Math.abs(deltaX) > 10) {
        state.isIntentConfirmed = true;
        this.startInteraction("touch");
      } else return;
    }
    if (evt.cancelable) evt.preventDefault();
    const currentY = touch.screenY;
    this.offset = this.clampOffset(state.startOffset - (currentY - state.startY));
    const now = performance.now();
    const dt = Duration.fromMillis(now - state.lastTimestamp);
    const dtMs = Duration.asMillis(dt);
    if (dtMs > 0) state.speed = (currentY - state.lastY) / dtMs;
    state.lastY = currentY;
    state.lastTimestamp = now;
    this.hooks.onScrollUpdate(true);
  };
  onTouchCancel = (_evt) => {
    const state = this.touchState;
    if (!state.isIntentConfirmed) {
      const { hadInertia, hadTimer, wasInteracting } = this.interruptedState;
      if (hadInertia || hadTimer || wasInteracting) this.endInteraction();
      return;
    }
    state.speed = 0;
    state.startY = 0;
    this.endInteraction();
  };
  onTouchEnd = (evt) => {
    const state = this.touchState;
    if (evt.touches.length > 0) {
      const remainingTouch = evt.touches[0];
      state.startY = remainingTouch.screenY;
      state.startX = remainingTouch.screenX;
      state.lastY = remainingTouch.screenY;
      state.startOffset = this.offset;
      state.lastTimestamp = performance.now();
      state.speed = 0;
      return;
    }
    if (!state.isIntentConfirmed) {
      const { hadInertia, hadTimer, wasInteracting } = this.interruptedState;
      if (hadInertia || hadTimer || wasInteracting) this.endInteraction();
      return;
    }
    state.isIntentConfirmed = false;
    if (evt.cancelable) evt.preventDefault();
    state.startY = 0;
    if (this.inertiaRafId) {
      cancelAnimationFrame(this.inertiaRafId);
      this.inertiaRafId = 0;
    }
    if (Math.abs(state.speed) < 0.1) state.speed = 0;
    if (Math.abs(state.speed) > 0.05) {
      let lastFrameTime = performance.now();
      const onScrollFrame = (time) => {
        const dt = Duration.fromMillis(time - lastFrameTime);
        lastFrameTime = time;
        const dtMs = Duration.asMillis(dt);
        if (dtMs <= 0 || dtMs > MAX_INERTIA_FRAME_DELTA_MS) {
          this.inertiaRafId = requestAnimationFrame(onScrollFrame);
          return;
        }
        if (Math.abs(state.speed) > 0.05) {
          this.offset -= state.speed * dtMs;
          this.offset = this.clampOffset(this.offset);
          const steps = Duration.divDuration(dt, BASE_FRAME_DURATION);
          state.speed *= 0.95 ** steps;
          this.hooks.onScrollUpdate(true);
          this.inertiaRafId = requestAnimationFrame(onScrollFrame);
        } else {
          this.inertiaRafId = 0;
          this.endInteraction();
        }
      };
      this.inertiaRafId = requestAnimationFrame(onScrollFrame);
    } else this.endInteraction();
  };
  onWheel = (evt) => {
    this.clearTimers();
    this.startInteraction("wheel");
    if (evt.cancelable) evt.preventDefault();
    if (evt.deltaMode === WheelEvent.DOM_DELTA_PIXEL) this.offset += evt.deltaY;
    else this.offset += evt.deltaY * 50;
    this.offset = this.clampOffset(this.offset);
    this.hooks.onScrollUpdate(false);
    this.wheelEndTimeoutId = window.setTimeout(() => {
      this.wheelEndTimeoutId = 0;
      this.endInteraction();
    }, WHEEL_IDLE_TIMEOUT_MS);
  };
  /**
  * 将给定的偏移量限制在当前的 [minOffset, maxOffset] 边界内
  */
  clampOffset(val) {
    const min2 = Math.min(this.minOffset, this.maxOffset);
    const max2 = Math.max(this.minOffset, this.maxOffset);
    return Math.min(Math.max(val, min2), max2);
  }
  /**
  * 滚动结束是否已超过 {@link AUTO_ALIGN_RESUME_DELAY_MS}
  */
  get canResumeAutoAlign() {
    return this.scrollEndTime !== void 0 && performance.now() - this.scrollEndTime >= AUTO_ALIGN_RESUME_DELAY_MS;
  }
  /**
  * 更新允许的滚动边界，并返回钳制后的实际 offset
  *
  * @description
  * 在歌词发生排版变化，如页面 `resize`、加载了新歌词、展开背景歌词、歌词行高度改变时，
  * 计算出当前视口内允许滚动的上限与下限，通过此方法传给滚动引擎以确保滚动不会越界
  */
  updateBoundary(min2, max2) {
    this.minOffset = Math.min(0, min2);
    this.maxOffset = Math.max(0, max2);
    this.offset = this.clampOffset(this.offset);
    return this.offset;
  }
  /**
  * 覆盖当前的滚动偏移量并终止正在进行的惯性动画或等待状态
  *
  * @description
  * 当需要清空全部用户手势带来的临时滚动状态时，例如，用户点击了某行歌词触发了
  * Seek、歌曲切歌、或者焦点切换时恢复自动对齐，调用此方法重置滚动引擎
  */
  resetScroll(targetOffset = 0) {
    this.clearTimers();
    this.scrollEndTime = void 0;
    this.isInteracting = false;
    this.touchState.isIntentConfirmed = false;
    this.touchState.speed = 0;
    this.touchState.startY = 0;
    this.touchState.lastY = 0;
    this.touchState.lastTimestamp = 0;
    this.offset = this.clampOffset(targetOffset);
  }
  clearTimers() {
    if (this.inertiaRafId) {
      cancelAnimationFrame(this.inertiaRafId);
      this.inertiaRafId = 0;
    }
    if (this.wheelEndTimeoutId) {
      window.clearTimeout(this.wheelEndTimeoutId);
      this.wheelEndTimeoutId = 0;
    }
  }
  dispose() {
    this.abortController.abort();
    this.clearTimers();
    this.scrollEndTime = void 0;
  }
};
var JITTER_TOLERANCE = Duration.fromMillis(150);
var DRIFT_SLACK = 0.5;
var MAX_TRUSTED_GAP = Duration.fromMillis(800);
var SeekDetector = class {
  now;
  lastMediaTime = MediaTime.ZERO;
  lastWallTime = 0;
  hasBaseline = false;
  /**
  * @param now 物理时钟读取函数，默认为 `performance.now`
  */
  constructor(now = () => performance.now()) {
    this.now = now;
  }
  /**
  * 推导本次进度变化是否为跳转
  *
  * @param time 下游推送的当前播放进度
  * @param isPlaying 当前是否在播放，决定本次推送应有的推进量与容差
  * @returns 是否应当按跳转处理
  */
  detect(time, isPlaying) {
    const wall = this.now();
    if (!this.hasBaseline) {
      this.rebase(time, wall);
      this.hasBaseline = true;
      return false;
    }
    if (time < this.lastMediaTime) {
      this.rebase(time, wall);
      return true;
    }
    const mediaDelta = MediaTime.since(time, this.lastMediaTime);
    const elapsed = Duration.clampPositive(Duration.fromMillis(wall - this.lastWallTime));
    const wallDelta = Duration.min(elapsed, MAX_TRUSTED_GAP);
    this.rebase(time, wall);
    const expected = isPlaying ? wallDelta : Duration.ZERO;
    const tolerance = isPlaying ? Duration.max(JITTER_TOLERANCE, Duration.mulF64(wallDelta, DRIFT_SLACK)) : JITTER_TOLERANCE;
    return Duration.sub(mediaDelta, expected) > tolerance;
  }
  reset() {
    this.hasBaseline = false;
    this.lastMediaTime = MediaTime.ZERO;
    this.lastWallTime = 0;
  }
  rebase(time, wall) {
    this.lastMediaTime = time;
    this.lastWallTime = wall;
  }
};
var SLOW_STIFFNESS = 90;
var SLOW_DAMPING = 15;
var MEDIUM_STIFFNESS = 140;
var MEDIUM_DAMPING = 22;
var MIN_INTERVAL = 100;
var MAX_INTERVAL = 800;
var MIN_STIFFNESS = 170;
var DAMPING_MULTIPLIER = 2.2;
var INTERVAL_EXPONENT = 0.2;
function getPosYSpringPolicy(isSeeking, isInterludeActive, intervalMs, isEndOfSong = false) {
  if (isSeeking || isInterludeActive) return {
    stiffness: SLOW_STIFFNESS,
    damping: SLOW_DAMPING
  };
  if (isEndOfSong) return {
    stiffness: MEDIUM_STIFFNESS,
    damping: MEDIUM_DAMPING
  };
  if (intervalMs == null) return {
    stiffness: SLOW_STIFFNESS,
    damping: SLOW_DAMPING
  };
  let ratio = 1 - (Math.min(Math.max(intervalMs, MIN_INTERVAL), MAX_INTERVAL) - MIN_INTERVAL) / 700;
  ratio = ratio ** INTERVAL_EXPONENT;
  const targetStiffness = MIN_STIFFNESS + ratio * 50;
  return {
    stiffness: targetStiffness,
    damping: Math.sqrt(targetStiffness) * DAMPING_MULTIPLIER
  };
}
var MIN_INTERLUDE_GAP = Duration.fromMillis(7e3);
var TimelineController = class {
  lyricBounds = [];
  /**
  * 全部歌词行中最晚的结束时间，用于判定歌曲是否播放完毕
  */
  maxEndTime = MediaTime.ZERO;
  /**
  * 预先计算的间奏区域
  */
  precalculatedInterludes = [];
  /**
  * 保存上次顺序扫描停止的位置，用于避免每次都从头遍历所有歌词，提高性能
  */
  playbackCursor = 0;
  interludeCursor = 0;
  playingGroupsSet = /* @__PURE__ */ new Set();
  highlightedGroupsSet = /* @__PURE__ */ new Set();
  nextPlayingSet = /* @__PURE__ */ new Set();
  nextHighlightedSet = /* @__PURE__ */ new Set();
  addedPlayingIds = [];
  removedPlayingIds = [];
  addedHighlightedIds = [];
  removedHighlightedIds = [];
  expiredHighlightedIds = [];
  snapshot = {
    currentTime: MediaTime.ZERO,
    playingGroups: this.playingGroupsSet,
    highlightedGroups: this.highlightedGroupsSet,
    scrollToIndex: 0,
    latestHighlightedIndex: void 0,
    isEndOfSong: false,
    activeInterlude: void 0,
    isFocusOnInterlude: false
  };
  diff = {
    hasChanged: false,
    isTimeJumped: false,
    addedPlaying: this.addedPlayingIds,
    removedPlaying: this.removedPlayingIds,
    addedHighlighted: this.addedHighlightedIds,
    removedHighlighted: this.removedHighlightedIds,
    isInterludeChanged: false,
    isScrollToChanged: false,
    isEndOfSongChanged: false
  };
  /**
  * 提前设置好歌词的时间数据，内部会根据此数据来进行时间线推导，同时预计算间奏区间
  *
  * @param bounds 歌词行的时间边界，**必须按 `startTime` 升序排列**，不按 `startTime`
  * 排列可能会导致时间推导出现意外情况
  */
  setTimeBounds(bounds) {
    this.lyricBounds = bounds;
    this.precalculatedInterludes = this.calculateInterludes(bounds);
    let maxEnd = MediaTime.ZERO;
    for (const bound of bounds) maxEnd = MediaTime.max(maxEnd, bound.endTime);
    this.maxEndTime = maxEnd;
    this.reset();
  }
  /**
  * 获取当前播放时间线状态的只读快照
  *
  * 用于给 UI 执行排版和计算各种歌词行的效果
  *
  * @remarks 在获取快照后，必须在同一帧内消费完毕，切勿保留其引用，因为下一帧就会被原地覆写
  * @returns 时间线快照
  */
  getSnapshot() {
    return this.snapshot;
  }
  /**
  * 将播放进度推进到指定时间，并返回相对上一帧的增量变化
  *
  * @remarks
  * 歌词行的高亮生命周期为：
  * * 命中 `[startTime, endTime)` 时高亮
  * * 唱完后不会自行熄灭，而是继续保持高亮
  *
  * 直到出现下列任一情况：
  *
  * 1. 有新的歌词行开始播放，此时已唱完的行被一起熄灭
  * 2. 进入间奏区间，此时清空全部高亮并把焦点交给间奏点
  * 3. 歌曲播放完毕，此时清空全部高亮并设置 {@link TimelineSnapshot.isEndOfSong} 为 true
  * 4. 发生跳转，此时按跳转后的时间重新推导
  *
  * @param time 当前播放时间
  * @param forceSeek 这次时间变化是否由跳转触发
  * @returns 相对上一帧的增量变化
  */
  sync(time, forceSeek = false) {
    this.addedPlayingIds.length = 0;
    this.removedPlayingIds.length = 0;
    this.addedHighlightedIds.length = 0;
    this.removedHighlightedIds.length = 0;
    const prevInterlude = this.snapshot.activeInterlude;
    const prevFocusOnInterlude = this.snapshot.isFocusOnInterlude;
    const prevScrollToIndex = this.snapshot.scrollToIndex;
    const prevEndOfSong = this.snapshot.isEndOfSong;
    const isTimeRetreating = time < this.snapshot.currentTime;
    const isJump = forceSeek || isTimeRetreating;
    const activeInterlude = this.resolveActiveInterlude(time, isJump);
    this.snapshot.activeInterlude = activeInterlude;
    const isPastLastLine = this.lyricBounds.length > 0 && time >= this.maxEndTime;
    if (isJump) this.performSeek(time, !!activeInterlude || isPastLastLine);
    else this.performPlayback(time);
    if (activeInterlude && this.playingGroupsSet.size === 0) this.flushAllHighlighted();
    if (isPastLastLine) this.flushAllHighlighted();
    this.updateInterludeFocus(activeInterlude);
    const isInterludeChanged = prevInterlude !== activeInterlude;
    const isFocusChanged = prevFocusOnInterlude !== this.snapshot.isFocusOnInterlude;
    const isScrollToChanged = prevScrollToIndex !== this.snapshot.scrollToIndex;
    const isEndOfSongChanged = isPastLastLine !== prevEndOfSong;
    const hasChanged = isJump || this.addedPlayingIds.length > 0 || this.removedPlayingIds.length > 0 || this.addedHighlightedIds.length > 0 || this.removedHighlightedIds.length > 0 || isInterludeChanged || isFocusChanged || isScrollToChanged || isEndOfSongChanged;
    this.snapshot.currentTime = time;
    if (this.highlightedGroupsSet.size > 0) {
      let maxIndex = -1;
      for (const id of this.highlightedGroupsSet) if (id > maxIndex) maxIndex = id;
      this.snapshot.latestHighlightedIndex = maxIndex;
    } else this.snapshot.latestHighlightedIndex = void 0;
    this.snapshot.isEndOfSong = isPastLastLine;
    this.diff.hasChanged = hasChanged;
    this.diff.isTimeJumped = isJump;
    this.diff.isInterludeChanged = isInterludeChanged;
    this.diff.isScrollToChanged = isScrollToChanged;
    this.diff.isEndOfSongChanged = isEndOfSongChanged;
    return this.diff;
  }
  /**
  * 处理正常播放时的时间线推导
  */
  performPlayback(time) {
    for (const lastPlayingId of this.playingGroupsSet) {
      const bound = this.lyricBounds[lastPlayingId];
      if (!bound || time < bound.startTime || bound.endTime <= time) {
        this.playingGroupsSet.delete(lastPlayingId);
        this.removedPlayingIds.push(lastPlayingId);
      }
    }
    let cursor = Math.max(0, this.playbackCursor);
    const len = this.lyricBounds.length;
    while (cursor < len) {
      const bound = this.lyricBounds[cursor];
      if (bound.startTime > time) break;
      if (bound.startTime <= time && bound.endTime > time && !this.playingGroupsSet.has(cursor)) {
        this.playingGroupsSet.add(cursor);
        this.addedPlayingIds.push(cursor);
      }
      cursor++;
    }
    this.playbackCursor = cursor;
    this.expiredHighlightedIds.length = 0;
    for (const id of this.highlightedGroupsSet) if (!this.playingGroupsSet.has(id)) this.expiredHighlightedIds.push(id);
    const addedPlayingCount = this.addedPlayingIds.length;
    const expiredCount = this.expiredHighlightedIds.length;
    for (let i = 0; i < addedPlayingCount; i++) {
      const id = this.addedPlayingIds[i];
      this.highlightedGroupsSet.add(id);
      this.addedHighlightedIds.push(id);
    }
    if (addedPlayingCount > 0) {
      for (let i = 0; i < expiredCount; i++) {
        const id = this.expiredHighlightedIds[i];
        this.highlightedGroupsSet.delete(id);
        this.removedHighlightedIds.push(id);
      }
      let minHighlighted = Number.POSITIVE_INFINITY;
      for (const id of this.highlightedGroupsSet) if (id < minHighlighted) minHighlighted = id;
      this.snapshot.scrollToIndex = minHighlighted;
    }
  }
  /**
  * 处理 Seek 时的时间线推导
  *
  * 直接按目标时间重建播放与高亮行集合，结果与正常播放到该时刻时一致
  *
  * @param time 跳转到的时间
  * @param dropLingeringWhenIdle 在没有任何行正在播放时，是否丢弃那些已经唱完、
  * 但在正常播放中仍会保持高亮的行，用于在间奏和播放完时清空高亮行
  */
  performSeek(time, dropLingeringWhenIdle) {
    const nextPlaying = this.nextPlayingSet;
    const nextHighlighted = this.nextHighlightedSet;
    nextPlaying.clear();
    nextHighlighted.clear();
    let left = 0;
    let right = this.lyricBounds.length - 1;
    let firstGreater = this.lyricBounds.length;
    while (left <= right) {
      const mid = left + right >> 1;
      if (this.lyricBounds[mid].startTime > time) {
        firstGreater = mid;
        right = mid - 1;
      } else left = mid + 1;
    }
    let anchorIndex = -1;
    for (let i = firstGreater - 1; i >= 0; i--) {
      const bound = this.lyricBounds[i];
      if (bound.endTime > bound.startTime) {
        anchorIndex = i;
        break;
      }
    }
    if (anchorIndex === -1) {
      this.playbackCursor = firstGreater;
      this.snapshot.scrollToIndex = 0;
      this.commitSeekDiff();
      return;
    }
    const anchorStart = this.lyricBounds[anchorIndex].startTime;
    let minPlaying = -1;
    let minHighlighted = -1;
    for (let i = anchorIndex; i >= 0; i--) {
      const bound = this.lyricBounds[i];
      if (bound.endTime <= anchorStart) continue;
      if (bound.startTime <= time && bound.endTime > time) {
        nextPlaying.add(i);
        minPlaying = i;
      }
      nextHighlighted.add(i);
      minHighlighted = i;
    }
    if (dropLingeringWhenIdle && nextPlaying.size === 0) nextHighlighted.clear();
    this.playbackCursor = minPlaying === -1 ? firstGreater : minPlaying;
    this.snapshot.scrollToIndex = minHighlighted;
    this.commitSeekDiff();
  }
  /**
  * 把 Seek 重建出的目标集合与上一帧的集合求对称差，输出发生变化的部分
  */
  commitSeekDiff() {
    for (const id of this.playingGroupsSet) if (!this.nextPlayingSet.has(id)) {
      this.playingGroupsSet.delete(id);
      this.removedPlayingIds.push(id);
    }
    for (const id of this.nextPlayingSet) if (!this.playingGroupsSet.has(id)) {
      this.playingGroupsSet.add(id);
      this.addedPlayingIds.push(id);
    }
    for (const id of this.highlightedGroupsSet) if (!this.nextHighlightedSet.has(id)) {
      this.highlightedGroupsSet.delete(id);
      this.removedHighlightedIds.push(id);
    }
    for (const id of this.nextHighlightedSet) if (!this.highlightedGroupsSet.has(id)) {
      this.highlightedGroupsSet.add(id);
      this.addedHighlightedIds.push(id);
    }
  }
  /**
  * 立即熄灭当前全部高亮歌词行
  *
  * 用于间奏与曲末这两个没有下一行接续、但必须清空高亮的场景
  */
  flushAllHighlighted() {
    if (this.highlightedGroupsSet.size === 0) return;
    for (const id of this.highlightedGroupsSet) this.removedHighlightedIds.push(id);
    this.highlightedGroupsSet.clear();
  }
  /**
  * 预计算全部间奏区间
  * @param bounds 按 `startTime` 升序排列的歌词时间边界
  * @returns 按时间升序排列、互不重叠的间奏区间，供二分查找与游标推进使用
  */
  calculateInterludes(bounds) {
    const interludes = [];
    let maxEnd = MediaTime.ZERO;
    for (let i = -1; i < bounds.length - 1; i++) {
      if (i >= 0) maxEnd = MediaTime.max(maxEnd, bounds[i].endTime);
      const gapEnd = MediaTime.max(maxEnd, bounds[i + 1].startTime);
      if (MediaTime.since(gapEnd, maxEnd) >= MIN_INTERLUDE_GAP) interludes.push({
        startTime: maxEnd,
        endTime: gapEnd,
        anchorLineIndex: i
      });
    }
    return interludes;
  }
  /**
  * 查找当前时间命中的间奏区间，并顺带推进或重定位间奏游标
  * @param time 当前播放时间
  * @param isSeek 当前帧是否为跳转
  * @returns 命中的间奏区间，未命中时为 undefined
  */
  resolveActiveInterlude(time, isSeek) {
    if (this.precalculatedInterludes.length === 0) return void 0;
    if (isSeek) {
      let cursor = this.precalculatedInterludes.length;
      let left = 0;
      let right = this.precalculatedInterludes.length - 1;
      while (left <= right) {
        const mid = left + right >> 1;
        if (this.precalculatedInterludes[mid].endTime > time) {
          cursor = mid;
          right = mid - 1;
        } else left = mid + 1;
      }
      this.interludeCursor = cursor;
      if (cursor < this.precalculatedInterludes.length) {
        const inter = this.precalculatedInterludes[cursor];
        if (time >= inter.startTime && time < inter.endTime) return inter;
      }
      return;
    }
    while (this.interludeCursor < this.precalculatedInterludes.length) {
      const inter = this.precalculatedInterludes[this.interludeCursor];
      if (time >= inter.startTime && time < inter.endTime) return inter;
      if (time >= inter.endTime) this.interludeCursor++;
      else break;
    }
  }
  /**
  * 根据间奏命中情况和当前高亮状态推导是否应当聚焦间奏点
  *
  * 处于间奏区域且没有任何歌词高亮时聚焦间奏点，否则交还给歌词行
  *
  * @param activeInterlude 当前命中的间奏区间
  */
  updateInterludeFocus(activeInterlude) {
    this.snapshot.isFocusOnInterlude = !!activeInterlude && this.highlightedGroupsSet.size === 0;
  }
  /**
  * 清空全部推导状态，回到时间原点
  */
  reset() {
    this.playbackCursor = 0;
    this.interludeCursor = 0;
    this.playingGroupsSet.clear();
    this.highlightedGroupsSet.clear();
    this.nextPlayingSet.clear();
    this.nextHighlightedSet.clear();
    this.snapshot.currentTime = MediaTime.ZERO;
    this.snapshot.scrollToIndex = 0;
    this.snapshot.latestHighlightedIndex = void 0;
    this.snapshot.isEndOfSong = false;
    this.snapshot.activeInterlude = void 0;
    this.snapshot.isFocusOnInterlude = false;
  }
};
function getEntrySize(entry) {
  if (entry.borderBoxSize && entry.borderBoxSize.length > 0) {
    const borderBox = entry.borderBoxSize[0];
    return [borderBox.inlineSize, borderBox.blockSize];
  }
  const el = entry.target;
  return [el.offsetWidth || entry.contentRect.width, el.offsetHeight || entry.contentRect.height];
}
var BRIGHTNESS_WINDOW_LINES = 2;
var LyricPlayerBase = class extends EventTarget {
  element = document.createElement("div");
  isPlaying = false;
  timelineController = new TimelineController();
  seekDetector = new SeekDetector();
  enableAutoSeekDetection = true;
  hasBottomContent = false;
  bottomLineObserver;
  /** @internal */
  lyricGroupElementMap = /* @__PURE__ */ new WeakMap();
  lyricLinesIndexes = /* @__PURE__ */ new WeakMap();
  disableSpring = false;
  dataManager = new LyricDataManager();
  get processedLines() {
    return this.dataManager.getProcessedLines();
  }
  get isNonDynamic() {
    return this.dataManager.getIsNonDynamic();
  }
  get hasDuetLine() {
    return this.dataManager.getHasDuetLine();
  }
  layoutState = { interludeDotsSize: [0, 0] };
  layoutConfig = {
    alignAnchor: LayoutAlignAnchor.Center,
    alignPosition: 0.35,
    overscanPx: 300
  };
  /** LayoutCalculator 所使用的排版上下文状态 */
  frameContext = {
    containerHeight: 0,
    scrollOffset: 0,
    target: {
      index: 0,
      type: "line"
    },
    bottomLineHeight: 0,
    interlude: void 0
  };
  /**
  * 逐帧刷新的视觉推导派生值
  *
  * 存放会在逐行循环内被反复求值的量，避免逐行重算
  */
  visualFrame = {
    /** 最靠后的高亮行，无高亮时回退到 `scrollToIndex` */
    latestIndex: 0,
    /** 已播放行的分界，`hidePassedLines` 启用时此行之前的歌词被隐藏 */
    passedBoundary: 0,
    /** 是否为窄视口，窄视口下模糊强度打折 */
    isNarrowViewport: false
  };
  interludeDots;
  bottomLine;
  enableBlur = true;
  enableScale = true;
  hidePassedLines = false;
  scrollEngine;
  scrollState = {
    isAutoAlignSuspended: false,
    isTouchScrolled: false
  };
  layoutCalculator = new LayoutCalculator();
  focusController = new FocusController();
  currentLyricGroups = [];
  lyricGroupSize = /* @__PURE__ */ new WeakMap();
  size = [0, 0];
  isPageVisible = true;
  /** 默认/回退单行歌词估算高度基准 (containerHeight / 5) */
  get defaultLineHeight() {
    return this.size[1] / 5;
  }
  /**
  * 获取指定索引歌词行的高度
  * @remarks 可能为测量值或估算值
  */
  getLineHeight(index) {
    return this.layoutCalculator.getLineHeight(index);
  }
  /** 是否强制让背景人声行始终后置（即始终在主歌词下方显示，不前置背景人声） */
  alwaysPostpositionBackground = false;
  posXSpringParams = {
    mass: 1,
    damping: 10,
    stiffness: 100
  };
  posYSpringParams = {
    mass: 0.9,
    damping: 15,
    stiffness: 90
  };
  scaleSpringParams = {
    mass: 2,
    damping: 25,
    stiffness: 100
  };
  scaleForBGSpringParams = {
    mass: 1,
    damping: 20,
    stiffness: 50
  };
  lyricGroupIndexMap = /* @__PURE__ */ new WeakMap();
  onPageShow = () => {
    this.isPageVisible = true;
    this.setCurrentTime(this.getCurrentTime(), true);
  };
  onPageHide = () => {
    this.isPageVisible = false;
  };
  onVisibilityChange = () => {
    if (document.visibilityState !== "visible") return;
    this.seekDetector.reset();
  };
  /** @internal */
  resizeObserver = new ResizeObserver(((entries) => {
    let shouldRelayout = false;
    let shouldRebuildPlayerStyle = false;
    let shouldUpdateFallback = false;
    for (const entry of entries) if (entry.target === this.element) {
      const rect = entry.contentRect;
      this.size[0] = rect.width;
      this.size[1] = rect.height;
      shouldRebuildPlayerStyle = true;
      shouldUpdateFallback = true;
    } else if (entry.target === this.interludeDots.getElement()) {
      const size = getEntrySize(entry);
      this.layoutState.interludeDotsSize[0] = size[0];
      this.layoutState.interludeDotsSize[1] = size[1];
      shouldRelayout = true;
    } else if (entry.target === this.bottomLine.getElement()) {
      const newSize = getEntrySize(entry);
      const oldSize = this.bottomLine.lineSize;
      if (newSize[0] !== oldSize[0] || newSize[1] !== oldSize[1]) {
        this.bottomLine.lineSize = newSize;
        shouldRelayout = true;
      }
    } else {
      const groupObj = this.lyricGroupElementMap.get(entry.target);
      if (groupObj) {
        const newSize = getEntrySize(entry);
        if (entry.target === groupObj.getElement()) {
          const oldSize = this.lyricGroupSize.get(groupObj) ?? [0, 0];
          if (newSize[0] !== oldSize[0] || newSize[1] !== oldSize[1]) {
            this.lyricGroupSize.set(groupObj, newSize);
            groupObj.onLineSizeChange(newSize);
            const index = this.lyricGroupIndexMap.get(groupObj) ?? -1;
            if (index !== -1) this.layoutCalculator.setLineHeight(index, newSize[1]);
            shouldRelayout = true;
          }
        } else groupObj.onBgSizeChange?.(newSize);
      }
    }
    if (shouldUpdateFallback) {
      this.layoutCalculator.updateUnmeasuredHeights(this.defaultLineHeight);
      shouldRelayout = true;
    }
    if (shouldRelayout) this.calcLayout(LayoutReason.Resize);
    if (shouldRebuildPlayerStyle) this.onResize();
  }));
  wordFadeWidth = 0.5;
  constructor(element) {
    super();
    if (element) this.element = element;
    this.element.classList.add("amll-lyric-player");
    this.interludeDots = this.createInterludeDots();
    this.bottomLine = this.createBottomLine();
    this.resizeObserver.observe(this.element);
    this.resizeObserver.observe(this.interludeDots.getElement());
    this.resizeObserver.observe(this.bottomLine.getElement());
    this.element.appendChild(this.interludeDots.getElement());
    this.element.appendChild(this.bottomLine.getElement());
    this.interludeDots.setTransform(0, 200);
    this.bottomLineObserver = new MutationObserver(() => {
      const newHasBottomContent = this.getBottomLineElement().innerHTML.trim().length > 0;
      if (this.hasBottomContent !== newHasBottomContent) {
        if (newHasBottomContent) this.bottomLine.resetPosition();
        this.hasBottomContent = newHasBottomContent;
        this.calcLayout(LayoutReason.ConfigChange);
      }
    });
    this.bottomLineObserver.observe(this.getBottomLineElement(), {
      childList: true,
      characterData: true,
      subtree: true
    });
    window.addEventListener("pageshow", this.onPageShow);
    window.addEventListener("pagehide", this.onPageHide);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.scrollEngine = new ScrollInteractionEngine(this.element, {
      onScrollUpdate: (isContinuous) => {
        this.calcLayout(isContinuous ? LayoutReason.ContinuousScroll : LayoutReason.DiscreteScroll);
      },
      onInteractionStart: (type) => {
        this.scrollState.isAutoAlignSuspended = true;
        this.scrollState.isTouchScrolled = type === "touch";
        this.calcLayout(LayoutReason.InteractionStart);
      }
    });
  }
  /**
  * 设置文字动画的渐变宽度，单位以歌词行的主文字字体大小的倍数为单位，默认为 0.5，即一个全角字符的一半宽度
  *
  * 如果要模拟 Apple Music for Android 的效果，可以设置为 1
  *
  * 如果要模拟 Apple Music for iPad 的效果，可以设置为 0.5
  *
  * 如果想要近乎禁用渐变效果，可以设置成非常接近 0 的小数（例如 `0.0001` ），但是**不可以为 0**
  *
  * @param value 需要设置的渐变宽度，单位以歌词行的主文字字体大小的倍数为单位，默认为 0.5
  */
  setWordFadeWidth(value = 0.5) {
    this.wordFadeWidth = Math.max(1e-4, value);
  }
  /**
  * 是否启用歌词行缩放效果，默认启用
  *
  * 如果启用，非选中的歌词行会轻微缩小以凸显当前播放歌词行效果
  *
  * 此效果对性能影响微乎其微，推荐启用
  * @param enable 是否启用歌词行缩放效果
  */
  setEnableScale(enable = true) {
    this.enableScale = enable;
    this.calcLayout(LayoutReason.ConfigChange);
  }
  /**
  * 获取当前是否启用了歌词行缩放效果
  * @returns 是否启用歌词行缩放效果
  */
  getEnableScale() {
    return this.enableScale;
  }
  /**
  * 获取当前文字动画的渐变宽度，单位以歌词行的主文字字体大小的倍数为单位
  * @returns 当前文字动画的渐变宽度，单位以歌词行的主文字字体大小的倍数为单位
  */
  getWordFadeWidth() {
    return this.wordFadeWidth;
  }
  /**
  * 设置持续性的跳转状态
  *
  * @deprecated 此方法已无实际作用，调用它不会产生任何效果，仅为兼容保留，将在未来移除
  *
  * 跳转状态现在由每次进度推送逐帧推导，不再存在需要外部显式解除的持续状态
  *
  * 跳转会通过以下三条途径被识别，三者同时生效：
  *
  * - {@link setCurrentTime} 的 `isSeek` 参数，由调用方明确告知某次进度变化是跳转
  * - 进度倒退，由内部无条件识别，不受任何开关控制
  * - 自动推导，由内部比对进度的实际推进量与它应有的推进量识别超量前进，默认启用，
  *   可通过 {@link setEnableAutoSeekDetection} 关闭
  */
  setIsSeeking(_isSeeking) {
  }
  /**
  * 设置是否自动推导跳转状态，默认启用
  *
  * 启用后，即使调用 {@link setCurrentTime} 时没有传入 `isSeek`，
  * 内部也会在进度前进时比较它的实际推进量与应有的推进量，超量前进即视为跳转
  *
  * 应有的推进量取决于当前的播放状态，因此请按 {@link pause} 与 {@link resume}
  * 的文档正确同步播放状态：
  * - 播放时以物理时钟的推进量为准，容差随之按比例放宽，以容纳倍速播放与不均匀的推送节奏
  * - 暂停时进度本不该前进，应有的推进量是零，因此任何超出抖动幅度的前进都会被视为跳转
  *
  * 这意味着进度信息的粒度粗于推送间隔时，粒度跳变的那一帧会因超量前进被视为跳转，
  * 此时应当改善进度来源的精度，或关闭此开关
  *
  * 较小的向前跳转可能无法被识别，但一般影响不大
  *
  * 此开关只控制上述超量前进的判定。进度倒退不受它控制，无论是否启用推导都会被视为跳转；
  * 进度保持不变则既不前进也不后退，不会被推导视为跳转
  *
  * 推导只会额外识别出跳转，不会否决已显式传入的跳转标志，因此如果你已经在正确传入
  * 跳转标志了，则一般无需关心此开关。若你的进度来源精度很差而导致超量前进被频繁误判，
  * 可以选择关闭
  *
  * @param enable 是否启用自动推导
  */
  setEnableAutoSeekDetection(enable = true) {
    if (this.enableAutoSeekDetection === enable) return;
    this.enableAutoSeekDetection = enable;
    this.seekDetector.reset();
  }
  /**
  * 获取当前是否启用了跳转状态的自动推导
  * @returns 是否启用自动推导
  */
  getEnableAutoSeekDetection() {
    return this.enableAutoSeekDetection;
  }
  /**
  * 设置是否隐藏已经播放过的歌词行，默认不隐藏
  * @param hide 是否隐藏已经播放过的歌词行，默认不隐藏
  */
  setHidePassedLines(hide) {
    this.hidePassedLines = hide;
    this.calcLayout(LayoutReason.ConfigChange);
  }
  /**
  * 设置是否启用歌词行的模糊效果
  * @param enable 是否启用
  */
  setEnableBlur(enable) {
    if (this.enableBlur === enable) return;
    this.enableBlur = enable;
    this.calcLayout(LayoutReason.ConfigChange);
  }
  /**
  * 批量更新歌词处理配置，包括优化和掩码设置
  *
  * @remarks
  * 此方法不会自动重建歌词行和刷新视图，
  * 适用于在渲染前预设配置、批量初始化，或需要手动控制 DOM 刷新时机的场景
  * @param config 需要更新的配置集合
  * @see {@link LyricDataConfig}
  */
  setLyricProcessConfig(config) {
    this.dataManager.setConfig(config);
  }
  /**
  * 批量更新歌词处理配置，包括优化和掩码设置
  *
  * 可以调用此方法以避免多次单独设置处理配置导致的多次刷新开销
  * @remarks 在设置完成后会自动重建歌词行和刷新视图
  * @param config 需要更新的配置集合
  * @see {@link LyricDataConfig}
  */
  updateLyricProcessConfig(config) {
    const currentOptimize = this.dataManager.getOptimizeOptions();
    const currentMaskMode = this.dataManager.getMaskMode();
    const currentMaskChar = this.dataManager.getMaskChar();
    const newOptimize = config.optimizeOptions !== void 0 ? config.optimizeOptions : currentOptimize;
    const newMaskMode = config.maskMode !== void 0 ? config.maskMode : currentMaskMode;
    const newMaskChar = config.maskChar !== void 0 ? config.maskChar : currentMaskChar;
    if (newMaskMode === currentMaskMode && newMaskChar === currentMaskChar && areOptimizeOptionsEqual(newOptimize, currentOptimize)) return;
    this.dataManager.setConfig({
      optimizeOptions: newOptimize,
      maskMode: newMaskMode,
      maskChar: newMaskChar
    });
    if (this.dataManager.getRawLines().length > 0) {
      this.rebuildLyricView(this.getCurrentTime());
      this.calcLayout(LayoutReason.ConfigChange);
    }
  }
  /**
  * 设置歌词中不雅用语的掩码模式
  * @remarks 在设置完成后会自动重建歌词行和刷新视图
  * @param mode 掩码模式
  * @see {@link MaskObsceneWordsMode}
  */
  setMaskObsceneWords(mode) {
    this.updateLyricProcessConfig({ maskMode: mode });
  }
  /**
  * 设置不雅用语掩码使用的字符，默认为 `*`
  * @remarks 在设置完成后会自动重建歌词行和刷新视图
  * @param char 单个字符，用于替换不雅用语中的字符
  */
  setMaskObsceneWordChar(char) {
    const c = char.charAt(0) || "*";
    this.updateLyricProcessConfig({ maskChar: c });
  }
  /**
  * 设置歌词的优化配置项，这些配置项默认全部开启
  * @remarks 在设置完成后会自动重建歌词行和刷新视图
  * @param options 优化配置选项
  * @see {@link OptimizeLyricOptions}
  */
  setOptimizeOptions(options) {
    const currentOpts = this.dataManager.getOptimizeOptions();
    this.updateLyricProcessConfig({ optimizeOptions: {
      ...currentOpts,
      ...options
    } });
  }
  rebuildLyricLines() {
    for (const group of this.currentLyricGroups) group.rebuildAllLines();
  }
  /**
  * 设置目标歌词行的对齐方式，默认为 `center`
  *
  * - 设置成 `top` 的话将会向目标歌词行的顶部对齐
  * - 设置成 `bottom` 的话将会向目标歌词行的底部对齐
  * - 设置成 `center` 的话将会向目标歌词行的垂直中心对齐
  * @param alignAnchor 歌词行对齐方式，详情见函数说明
  */
  setAlignAnchor(alignAnchor) {
    this.layoutConfig.alignAnchor = alignAnchor;
  }
  /**
  * 设置默认的歌词行对齐位置，相对于整个歌词播放组件的大小位置，默认为 `0.5`
  * @param alignPosition 一个 `[0.0-1.0]` 之间的任意数字，代表组件高度由上到下的比例位置
  */
  setAlignPosition(alignPosition) {
    this.layoutConfig.alignPosition = alignPosition;
  }
  /**
  * 设置 overscan（视图上下额外缓冲渲染区）距离，单位：像素。
  * @param px 像素值，默认 300
  */
  setOverscanPx(px) {
    this.layoutConfig.overscanPx = clampPositive(px | 0);
  }
  /** 获取当前 overscan 像素距离 */
  getOverscanPx() {
    return this.layoutConfig.overscanPx;
  }
  /**
  * 设置是否使用物理弹簧算法实现歌词动画效果，默认启用
  *
  * 如果启用，则会通过弹簧算法实时处理歌词位置，但是需要性能足够强劲的电脑方可流畅运行
  *
  * 如果不启用，则会回退到基于 `transition` 的过渡效果，对低性能的机器比较友好，但是效果会比较单一
  */
  setEnableSpring(enable = true) {
    this.disableSpring = !enable;
    if (enable) this.element.classList.remove(lyric_player_module_default.disableSpring);
    else this.element.classList.add(lyric_player_module_default.disableSpring);
    this.calcLayout(LayoutReason.ConfigChange);
  }
  /**
  * 获取当前是否启用了物理弹簧
  * @returns 是否启用物理弹簧
  */
  getEnableSpring() {
    return !this.disableSpring;
  }
  /**
  * 设置当前播放歌词，要注意传入后这个数组内的信息不得修改，否则会发生错误
  * @param lines 歌词数组
  * @param initialTime 初始时间，默认为 0
  * @throws {TypeError} 歌词时间戳不是有限的非负数字
  * @throws {RangeError} 任一行、单词或注音的开始时间晚于结束时间
  */
  setLyricLines(lines, initialTime = 0) {
    if (false) console.log("\u8BBE\u7F6E\u6B4C\u8BCD\u884C", lines, initialTime);
    this.dataManager.setOriginalLines(lines);
    this.rebuildLyricView(initialTime);
  }
  /**
  * 获取当前是否在播放
  * @returns 当前是否在播放
  */
  getIsPlaying() {
    return this.isPlaying;
  }
  /**
  * 设置当前播放进度，此时将会更新内部的歌词进度信息。
  *
  * 内部会根据调用间隔和播放进度自动决定应如何滚动和显示歌词，所以此方法的调用频率越快越准确越好。
  * 调用频率较低或进度细度过粗可能会导致歌词显示延迟或导致自动跳转推导错误。
  * 调用完成后，应每帧调用 {@link update} 方法来执行歌词动画效果。此函数本身不会触发动画效果。
  *
  * 当 `isSeek` 为 `true` 时，将强制按跳转处理，并在下次调用 {@link update} 时触发一系列的行为变更，
  * 具体请参考 <https://amll.dev/guides/component/seeking>，因此请只在真正跳转时设为 `true`
  *
  * @param time 当前播放进度，单位为毫秒，非有限值会被静默忽略
  * @param isSeek 是否强制按跳转处理，默认交由内部推导
  * @see {@link setEnableAutoSeekDetection} 自动推导跳转状态的文档
  * @see https://amll.dev/guides/component/sequence#播放进度
  */
  setCurrentTime(time, isSeek = false) {
    if (!Number.isFinite(time)) return;
    const mediaTime = MediaTime.round(MediaTime.fromMillis(time));
    const isDetectedSeek = this.enableAutoSeekDetection ? this.seekDetector.detect(mediaTime, this.isPlaying) : false;
    this.syncTime(mediaTime, isSeek || isDetectedSeek);
  }
  /**
  * 推进时间线并把增量变化应用到视图上
  * @param mediaTime 当前播放进度
  * @param isSeek 这次进度变化是否为跳转
  */
  syncTime(mediaTime, isSeek) {
    const wasFocusOnInterlude = this.timelineController.getSnapshot().isFocusOnInterlude;
    const diff = this.timelineController.sync(mediaTime, isSeek);
    this.interludeDots.syncClock(mediaTime);
    if (!diff.hasChanged) return;
    const isTimeJumped = diff.isTimeJumped;
    const snapshot = this.timelineController.getSnapshot();
    for (let i = 0; i < diff.removedHighlighted.length; i++) this.currentLyricGroups[diff.removedHighlighted[i]]?.disable();
    if (isTimeJumped) for (const index of snapshot.highlightedGroups) this.currentLyricGroups[index]?.enable();
    else for (let i = 0; i < diff.addedHighlighted.length; i++) this.currentLyricGroups[diff.addedHighlighted[i]]?.enable();
    if (isTimeJumped) {
      if (!this.scrollState.isTouchScrolled) this.resetScroll();
    } else if ((diff.isScrollToChanged || wasFocusOnInterlude) && !snapshot.isFocusOnInterlude && snapshot.playingGroups.has(snapshot.scrollToIndex) && this.scrollState.isAutoAlignSuspended && this.scrollEngine.canResumeAutoAlign && this.currentLyricGroups[snapshot.scrollToIndex]?.isInRenderRange(false)) this.resetScroll();
    if (diff.isInterludeChanged || diff.isScrollToChanged || diff.isEndOfSongChanged || isTimeJumped) this.updateSpringParams(!!snapshot.activeInterlude, isTimeJumped, snapshot.isEndOfSong);
    this.calcLayout(isTimeJumped ? LayoutReason.Seek : LayoutReason.PlaybackTick);
  }
  /**
  * 重新构建歌词行和时间状态
  *
  * 一般用于在调用 {@link setLyricProcessConfig} 更新配置后手动刷新视图，
  * 或在外部样式/DOM 结构发生改变后重置歌词视图
  *
  * @param initialTime 重建后对齐的初始时间（毫秒），默认使用当前播放进度
  */
  rebuildLyricView(initialTime = this.getCurrentTime()) {
    this.resetScroll();
    this.focusController.reset();
    if (this.getBottomLineElement().innerHTML.trim().length > 0) this.bottomLine.resetPosition();
    for (const group of this.currentLyricGroups) group.dispose();
    this.currentLyricGroups = [];
    this.interludeDots.clearInterlude(true);
    this.buildLyricGroups();
    this.currentLyricGroups.sort((a, b) => MediaTime.cmp(a.startTime, b.startTime));
    for (let i = 0; i < this.currentLyricGroups.length; i++) this.lyricGroupIndexMap.set(this.currentLyricGroups[i], i);
    const bounds = this.currentLyricGroups.map((group) => ({
      startTime: group.startTime,
      endTime: group.endTime
    }));
    this.timelineController.setTimeBounds(bounds);
    this.layoutCalculator.initHeights(this.currentLyricGroups.length, this.defaultLineHeight);
    this.seekDetector.reset();
    this.setCurrentTime(initialTime, true);
    this.calcLayout(LayoutReason.RebuildView);
    if (false) console.log("\u6B4C\u8BCD\u89C6\u56FE\u91CD\u5EFA\u5B8C\u6210", this);
  }
  /**
  * 更新歌词纵向滚动动画的弹簧参数。
  *
  * 其策略为：
  * - seeking 或间奏时使用更稳定的固定参数
  * - 普通播放时根据相邻歌词的时间间隔动态调整 stiffness / damping
  * - 播放完毕时使用中速弹簧参数
  *
  * @param isInterludeActive 当前是否命中间奏区间
  * @param isSeeking 本次同步的时间轴是否发生了跳转
  * @param isEndOfSong 歌曲是否播放完毕
  */
  updateSpringParams(isInterludeActive, isSeeking, isEndOfSong) {
    if (!this.getEnableSpring() || this.currentLyricGroups.length === 0) return;
    const { scrollToIndex } = this.timelineController.getSnapshot();
    const currentGroup = this.currentLyricGroups[scrollToIndex];
    const prevGroup = this.currentLyricGroups[scrollToIndex - 1];
    let interval;
    if (currentGroup && prevGroup) interval = Duration.asMillis(MediaTime.since(currentGroup.startTime, prevGroup.startTime));
    const policy = getPosYSpringPolicy(isSeeking, isInterludeActive, interval, isEndOfSong);
    this.setLinePosYSpringParams(policy);
  }
  /**
  * 重新计算歌词行的几何排版坐标与视觉状态
  *
  * 此方法不会触发 DOM 强制重排
  *
  * 计算完成后，在每一帧调用 `update()` / `commitChanges()` 即可让歌词平滑移动至目标位置
  *
  * @internal 仅供内部和绑定包使用
  * @param reason 触发排版布局更新的原因场景
  */
  calcLayout(reason) {
    const strategy = LayoutReasonStrategyMap[reason];
    const snapshot = this.timelineController.getSnapshot();
    const interlude = snapshot.activeInterlude;
    let canDisplayInterlude = false;
    if (interlude) canDisplayInterlude = this.interludeDots.setInterlude([interlude.startTime, interlude.endTime], snapshot.currentTime, strategy.resetInterlude, interlude.anchorLineIndex);
    else this.interludeDots.clearInterlude();
    const focalTarget = this.focusController.resolve(snapshot, this.currentLyricGroups.length, {
      isAutoAlignSuspended: this.scrollState.isAutoAlignSuspended,
      hasBottomContent: this.hasBottomContent,
      canDisplayInterlude
    });
    const dotMargin = (this.baseFontSize || 24) * 0.4;
    const totalInterludeHeight = this.layoutState.interludeDotsSize[1] + dotMargin * 2;
    const ctx = this.frameContext;
    ctx.containerHeight = this.size[1];
    ctx.target = focalTarget;
    ctx.bottomLineHeight = this.bottomLine.lineSize[1] || 0;
    const activeInterludeForLayout = canDisplayInterlude ? interlude : void 0;
    const interludeAnchorIndex = LayoutCalculator.resolveInterludeAnchorIndex(activeInterludeForLayout, focalTarget);
    if (interludeAnchorIndex !== void 0) {
      ctx.interlude = ctx.interlude || {
        totalHeight: 0,
        anchorIndex: 0
      };
      ctx.interlude.totalHeight = totalInterludeHeight;
      ctx.interlude.anchorIndex = interludeAnchorIndex;
    } else ctx.interlude = void 0;
    const { bounds, session } = this.layoutCalculator.beginFrame(ctx, this.layoutConfig);
    ctx.scrollOffset = this.scrollEngine.updateBoundary(bounds.min, bounds.max);
    const result = this.layoutCalculator.commit(session, ctx.scrollOffset);
    if (result.hasInterlude && canDisplayInterlude && interlude) {
      const nextLineIndex = interlude.anchorLineIndex + 1;
      const targetX = this.currentLyricGroups[nextLineIndex]?.mainLine.getLine().isDuet ?? false ? this.size[0] - this.layoutState.interludeDotsSize[0] : 0;
      this.interludeDots.setTransform(targetX, result.interludeY + dotMargin, strategy.snapPosY || !this.getEnableSpring());
    }
    const visual = this.visualFrame;
    visual.latestIndex = snapshot.latestHighlightedIndex ?? snapshot.scrollToIndex;
    visual.passedBoundary = interlude ? interlude.anchorLineIndex + 1 : snapshot.scrollToIndex;
    visual.isNarrowViewport = this.size[0] <= 1024;
    let windowEarliest = snapshot.scrollToIndex;
    let windowLatest = snapshot.scrollToIndex;
    for (const index of snapshot.highlightedGroups) {
      if (index < windowEarliest) windowEarliest = index;
      if (index > windowLatest) windowLatest = index;
    }
    const brightnessWindowFrom = windowEarliest - BRIGHTNESS_WINDOW_LINES;
    const brightnessWindowTo = windowLatest + BRIGHTNESS_WINDOW_LINES;
    const activeCount = result.lineCount;
    let delay = Duration.ZERO;
    let baseDelay = strategy.disableStagger ? Duration.ZERO : Duration.fromSecs(0.05);
    for (let i = 0; i < activeCount; i++) {
      const group = this.currentLyricGroups[i];
      const instruction = result.lineInstructions[i];
      const curPos = instruction.y;
      const isInViewport = instruction.isInViewport;
      const isActive = this.resolveIsActive(i, snapshot);
      group.setTransform(curPos, strategy.snapPosY, delay, isActive, this.resolveOpacity(i, isInViewport, snapshot), this.resolveBlurLevel(i, isActive, isInViewport, snapshot), i >= brightnessWindowFrom && i <= brightnessWindowTo);
      if (curPos + instruction.height >= 0) {
        delay = Duration.add(delay, baseDelay);
        if (i >= snapshot.scrollToIndex) baseDelay = Duration.mulF64(baseDelay, 1 / 1.05);
      }
    }
    const isBottomFocused = focalTarget.type === "bottom";
    this.bottomLine.setFocused(isBottomFocused);
    this.bottomLine.setTransform(result.bottomLineY, this.resolveBlurLevel(activeCount, isBottomFocused, result.isBottomLineInViewport, snapshot), strategy.snapPosY, delay);
  }
  /**
  * 推导某一行是否处于激活状态
  * @param index 歌词行索引
  * @param snapshot 当前帧的时间线快照
  */
  resolveIsActive(index, snapshot) {
    return snapshot.highlightedGroups.has(index) || index >= snapshot.scrollToIndex && index < this.visualFrame.latestIndex;
  }
  /**
  * 推导一行的目标透明度
  * @param index 歌词行索引
  * @param isInViewport 该行是否在可视区域内
  * @param snapshot 当前帧的时间线快照
  */
  resolveOpacity(index, isInViewport, snapshot) {
    if (!isInViewport) return 0;
    if (this.hidePassedLines && this.isPlaying && index < this.visualFrame.passedBoundary) return 1e-4;
    if (snapshot.highlightedGroups.has(index)) return 0.85;
    return this.isNonDynamic ? 0.2 : 1;
  }
  /**
  * 按距焦点的行距推导模糊档位
  * @param index 歌词行索引，底栏传入歌词总行数
  * @param isFocused 该目标是否为当前焦点，歌词行传 `isActive`，底栏传是否聚焦底栏
  * @param isInViewport 该目标是否在可视区域内
  * @param snapshot 当前帧的时间线快照
  */
  resolveBlurLevel(index, isFocused, isInViewport, snapshot) {
    if (!this.enableBlur) return 0;
    if (!isInViewport) return 0;
    if (this.scrollState.isTouchScrolled || isFocused) return 0;
    const scrollToIndex = snapshot.scrollToIndex;
    const level = 1 + (index < scrollToIndex ? Math.abs(scrollToIndex - index) + 1 : Math.abs(index - this.visualFrame.latestIndex));
    return this.visualFrame.isNarrowViewport ? level * 0.8 : level;
  }
  /**
  * 设置所有歌词行、底栏和间奏点在横坐标上的弹簧属性，包括重量、弹力和阻力。
  *
  * @param params 需要设置的弹簧属性，提供的属性将会覆盖原来的属性，未提供的属性将会保持原样
  * @deprecated 考虑到横向弹簧效果并不常见，所以这个函数将会在未来的版本中移除
  */
  setLinePosXSpringParams(_params = {}) {
  }
  /**
  * 设置所有歌词行、底栏和间奏点在​纵坐标上的弹簧属性，包括重量、弹力和阻力。
  *
  * @param params 需要设置的弹簧属性，提供的属性将会覆盖原来的属性，未提供的属性将会保持原样
  */
  setLinePosYSpringParams(params = {}) {
    this.posYSpringParams = {
      ...this.posYSpringParams,
      ...params
    };
    this.bottomLine.lineTransforms.posY.updateParams(this.posYSpringParams);
    this.interludeDots.posY.updateParams(this.posYSpringParams);
    for (const group of this.currentLyricGroups) {
      group.syncPositionAnimation?.();
      group.posY.updateParams(this.posYSpringParams);
      group.bgSlideY.updateParams(this.posYSpringParams);
    }
  }
  /**
  * 设置所有歌词行在​缩放大小上的弹簧属性，包括重量、弹力和阻力。
  *
  * @param params 需要设置的弹簧属性，提供的属性将会覆盖原来的属性，未提供的属性将会保持原样
  */
  setLineScaleSpringParams(params = {}) {
    this.scaleSpringParams = {
      ...this.scaleSpringParams,
      ...params
    };
    this.scaleForBGSpringParams = {
      ...this.scaleForBGSpringParams,
      ...params
    };
    for (const group of this.currentLyricGroups) {
      group.mainLine.lineTransforms.scale.updateParams(this.scaleSpringParams);
      group.bgLine?.lineTransforms.scale.updateParams(this.scaleForBGSpringParams);
    }
  }
  /**
  * 暂停部分效果演出，目前会暂停播放间奏点的动画，且将背景歌词显示出来
  */
  pause() {
    this.interludeDots.pause();
    if (this.isPlaying) {
      this.isPlaying = false;
      this.calcLayout(LayoutReason.ConfigChange);
    }
  }
  /**
  * 恢复部分效果演出，目前会恢复播放间奏点的动画
  */
  resume() {
    this.interludeDots.resume();
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.calcLayout(LayoutReason.ConfigChange);
    }
  }
  /**
  * 更新动画，这个函数应该被逐帧调用或者在以下情况下调用一次：
  *
  * 1. 刚刚调用完设置歌词函数的时候
  * @param delta 距离上一次被调用到现在的时长，单位为毫秒（可为浮点数）
  */
  update(delta = 0) {
    const d = Duration.min(Duration.fromMillis(delta), MAX_FRAME_DELTA);
    this.bottomLine.update(d);
    this.interludeDots.update(d);
  }
  onResize() {
  }
  /**
  * 获取一个特殊的底栏元素，默认是空白的，可以往内部添加任意元素
  *
  * 这个元素始终在歌词的底部，可以用于显示歌曲创作者等信息
  *
  * 但是请勿删除该元素，只能在内部存放元素
  *
  * @returns 一个元素，可以往内部添加任意元素
  */
  getBottomLineElement() {
    return this.bottomLine.getContentElement?.() ?? this.bottomLine.getElement();
  }
  /**
  * 重置用户滚动状态并恢复自动对齐
  *
  * 一个典型的使用场景是在用户滚动完毕、但歌词未自动归位时立刻归位
  */
  resetScroll() {
    this.scrollEngine.resetScroll(0);
    this.scrollState.isAutoAlignSuspended = false;
    this.scrollState.isTouchScrolled = false;
  }
  /**
  * 获取当前播放的、未经过优化和掩码处理的歌词数组
  *
  * 一般和最后调用 `setLyricLines` 给予的参数一样
  * @returns 当前歌词数组
  */
  getLyricLines() {
    return this.dataManager.getRawLines();
  }
  /**
  * 获取当前歌词的播放位置
  *
  * 一般和最后调用 `setCurrentTime` 给予的参数一样
  * @returns 当前播放位置
  */
  getCurrentTime() {
    return MediaTime.asMillis(this.timelineController.getSnapshot().currentTime);
  }
  /**
  * 设置是否让背景人声行始终后置显示
  *
  * 默认情况下，如果背景歌词开始时间早于主歌词，会在主歌词上方展示；
  * 如果设置为 `true`，则无论时间顺序如何，背景歌词都会始终在主歌词下方展示
  * @param enable 是否启用始终后置
  */
  setAlwaysPostpositionBackground(enable) {
    if (this.alwaysPostpositionBackground === enable) return;
    this.alwaysPostpositionBackground = enable;
    this.rebuildLyricLines();
    this.calcLayout(LayoutReason.ConfigChange);
  }
  /** 获取当前是否设置了让背景人声行始终后置显示 */
  getAlwaysPostpositionBackground() {
    return this.alwaysPostpositionBackground;
  }
  getElement() {
    return this.element;
  }
  dispose() {
    this.scrollEngine.dispose();
    this.element.remove();
    this.bottomLineObserver.disconnect();
    this.interludeDots.dispose();
    this.bottomLine.dispose();
    window.removeEventListener("pageshow", this.onPageShow);
    window.removeEventListener("pagehide", this.onPageHide);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
  }
};
function derivative(f) {
  const h = 1e-3;
  return (x) => (f(x + h) - f(x - h)) / (2 * h);
}
function getVelocity(f) {
  return derivative(f);
}
var Spring = class {
  currentPosition = 0;
  targetPosition = 0;
  currentTime = 0;
  atRest = true;
  params = {};
  currentSolver;
  getV;
  getV2;
  queueParams;
  queuePosition;
  constructor(currentPosition = 0) {
    this.targetPosition = currentPosition;
    this.currentPosition = this.targetPosition;
    this.currentSolver = () => this.targetPosition;
    this.getV = () => 0;
    this.getV2 = () => 0;
  }
  resetSolver() {
    const curV = this.getV(this.currentTime);
    this.currentTime = 0;
    this.atRest = false;
    this.currentSolver = solveSpring(this.currentPosition, curV, this.targetPosition, 0, this.params);
    this.getV = getVelocity(this.currentSolver);
    this.getV2 = getVelocity(this.getV);
  }
  arrived() {
    if (this.queueParams !== void 0 || this.queuePosition !== void 0) return false;
    return this.atRest || Math.abs(this.targetPosition - this.currentPosition) < 0.01 && Math.abs(this.getV(this.currentTime)) < 0.01 && Math.abs(this.getV2(this.currentTime)) < 0.01;
  }
  setPosition(targetPosition) {
    this.targetPosition = targetPosition;
    this.currentPosition = targetPosition;
    this.atRest = true;
    this.currentSolver = () => this.targetPosition;
    this.getV = () => 0;
    this.getV2 = () => 0;
  }
  update(delta = Duration.ZERO) {
    if (this.atRest && this.arrived()) return;
    const dt = Duration.asSecsF64(delta);
    this.currentTime += dt;
    this.currentPosition = this.currentSolver(this.currentTime);
    if (this.queueParams) {
      this.queueParams.time -= dt;
      if (this.queueParams.time <= 0) this.updateParams({ ...this.queueParams });
    }
    if (this.queuePosition) {
      this.queuePosition.time -= dt;
      if (this.queuePosition.time <= 0) this.setTargetPosition(this.queuePosition.position);
    }
    if (this.arrived()) this.setPosition(this.targetPosition);
  }
  updateParams(params, delay = Duration.ZERO) {
    const delaySecs = Duration.asSecsF64(delay);
    if (delaySecs > 0) this.queueParams = {
      ...this.queuePosition ?? {},
      ...params,
      time: delaySecs
    };
    else {
      this.queuePosition = void 0;
      this.params = {
        ...this.params,
        ...params
      };
      this.resetSolver();
    }
  }
  setTargetPosition(targetPosition, delay = Duration.ZERO) {
    const delaySecs = Duration.asSecsF64(delay);
    if (delaySecs <= 0 && Math.abs(this.targetPosition - targetPosition) < 1e-3) {
      this.queuePosition = void 0;
      return;
    }
    if (delaySecs > 0) this.queuePosition = {
      ...this.queuePosition ?? {},
      position: targetPosition,
      time: delaySecs
    };
    else {
      this.queuePosition = void 0;
      this.targetPosition = targetPosition;
      this.resetSolver();
    }
  }
  getCurrentPosition() {
    return this.currentPosition;
  }
};
function solveSpring(from, velocity, to, delay = 0, params) {
  const soft = params?.soft ?? false;
  const stiffness = params?.stiffness ?? 100;
  const damping = params?.damping ?? 10;
  const mass = params?.mass ?? 1;
  const delta = to - from;
  if (soft || 1 <= damping / (2 * Math.sqrt(stiffness * mass))) {
    const angular_frequency = -Math.sqrt(stiffness / mass);
    const leftover2 = -angular_frequency * delta - velocity;
    return (t) => {
      t -= delay;
      if (t < 0) return from;
      return to - (delta + t * leftover2) * Math.E ** (t * angular_frequency);
    };
  }
  const damping_frequency = Math.sqrt(4 * mass * stiffness - damping ** 2);
  const leftover = (damping * delta - 2 * mass * velocity) / damping_frequency;
  const dfm = 0.5 * damping_frequency / mass;
  const dm = -(0.5 * damping) / mass;
  return (t) => {
    t -= delay;
    if (t < 0) return from;
    return to - (Math.cos(t * dfm) * delta + Math.sin(t * dfm) * leftover) * Math.E ** (t * dm);
  };
}
var BottomLineEl = class {
  lyricPlayer;
  element = document.createElement("div");
  contentElement = document.createElement("div");
  top = 0;
  isFocused = false;
  blur = 0;
  lastTransformStyle = "";
  lastFilterStyle = "";
  lineTransforms = { posY: new Spring(0) };
  /**
  * 底栏当前测量得到的尺寸
  *
  * 由播放器的 ResizeObserver 回调写入
  */
  lineSize = [0, 0];
  constructor(lyricPlayer) {
    this.lyricPlayer = lyricPlayer;
    this.element.setAttribute("class", `${lyric_player_module_default.lyricLineWrapper} ${lyric_player_module_default.bottomLineWrapper}`);
    this.element.dataset.amllRole = "bottom-line-wrapper";
    this.contentElement.setAttribute("class", `${lyric_player_module_default.lyricLine} ${lyric_player_module_default.bottomLine}`);
    this.contentElement.dataset.amllRole = "bottom-line";
    this.contentElement.dataset.bottomLine = "true";
    this.element.appendChild(this.contentElement);
    this.rebuildStyle();
  }
  getElement() {
    return this.element;
  }
  getContentElement() {
    return this.contentElement;
  }
  resetPosition() {
    this.lineTransforms.posY.setPosition(window.innerHeight * 2);
    this.rebuildStyle();
  }
  /**
  * 设置底栏是否处于聚焦状态
  *
  * 一般在歌曲播放完毕且底栏有内容时聚焦到底栏并设为 true
  */
  setFocused(focused) {
    if (this.isFocused !== focused) {
      this.isFocused = focused;
      this.contentElement.classList.toggle(lyric_player_module_default.gradientMask, focused);
      if (focused) this.element.dataset.focused = "true";
      else delete this.element.dataset.focused;
    }
  }
  setTransform(top = this.top, blur = 0, immediate = false, delay = Duration.ZERO) {
    this.top = top;
    if (immediate || !this.lyricPlayer.getEnableSpring()) {
      this.blur = Math.min(32, blur);
      if (immediate) this.element.classList.add(lyric_player_module_default.tmpDisableTransition);
      this.lineTransforms.posY.setPosition(top);
      this.rebuildStyle();
      if (immediate) requestAnimationFrame(() => {
        this.element.classList.remove(lyric_player_module_default.tmpDisableTransition);
      });
    } else {
      this.blur = Math.min(5, blur);
      this.lineTransforms.posY.setTargetPosition(top, delay);
    }
  }
  /**
  * 逐帧推进弹簧动画并应用样式
  * @param delta 距离上一次调用的时长
  */
  update(delta = Duration.ZERO) {
    if (!this.lyricPlayer.getEnableSpring()) return;
    this.lineTransforms.posY.update(delta);
    this.rebuildStyle();
  }
  /**
  * 将弹簧当前位置与模糊值写入内联样式
  */
  rebuildStyle() {
    const style = this.element.style;
    const transformStr = `translate(0px, ${this.lineTransforms.posY.getCurrentPosition().toFixed(2)}px)`;
    if (this.lastTransformStyle !== transformStr) {
      this.lastTransformStyle = transformStr;
      style.transform = transformStr;
    }
    const blurVal = Math.min(5, this.blur);
    const filterStr = blurVal > 0.01 ? `blur(${blurVal.toFixed(2)}px)` : "none";
    if (this.lastFilterStyle !== filterStr) {
      this.lastFilterStyle = filterStr;
      style.filter = filterStr;
    }
  }
  dispose() {
    this.element.remove();
  }
};
var DOT3_TRAILING_MS = 750;
var EXIT_PHASE1_MS = 750;
var EXIT_PHASE2_MS = 250;
var EXIT_TOTAL_MS = 1e3;
var EXIT_FADE_MS = 250;
var DISMISS_FADE_MS = 150;
var ENTER_HOLD_MS = 500;
var ENTER_FADE_MS = 180;
var DOT_ENTER_FADE_MS = 750;
var DOT_ENTER_STAGGER_MS = 80;
var DOT_ENTER_TOTAL_MS = 910;
var BREATHE_BASE_PERIOD_MS = 4e3;
var FALLBACK_HOLD_THRESHOLD_MS = 3e3;
var BREATHE_MAX_SCALE = 1.25;
var DOT_INACTIVE_OPACITY = 0.2;
var DOT_COUNT = 3;
var lightingEasing = bezier(0.56, 0.01, 0.45, 1);
var enterFadeEasing = bezier(0.59, 0.02, 0.07, 1);
var exitPhase1Easing = bezier(0.14, 0.06, 0.25, 1);
var exitPhase2Easing = bezier(0.29, 0.03, 1, 0.38);
var exitFadeEasing = bezier(0.43, 0.08, 0.83, 0.31);
var HIDDEN_SNAPSHOT = {
  isActive: false,
  dotOpacities: [
    0,
    0,
    0
  ],
  scale: 1,
  opacity: 0
};
var InterludeDotsBase = class {
  left = 0;
  top = 0;
  posY = new Spring(0);
  /**
  * 下一次设置变换位置时是否直接吸附到目标位置
  *
  * 演出重建或位置跳变时新旧坐标可能相距很远，走弹簧会看到间奏点从旧位置滑入的残影
  */
  shouldSnapPosY = true;
  currentTime = MediaTime.ZERO;
  playing = true;
  phase = "idle";
  mode = "breathe";
  fadeElapsedMs = 0;
  fadeInitialOpacity = 0;
  startTime = MediaTime.ZERO;
  endTime = MediaTime.ZERO;
  anchorTime = MediaTime.ZERO;
  delayEndMs = 0;
  bodyEndMs = 0;
  totalEndMs = 0;
  breathePeriodMs = BREATHE_BASE_PERIOD_MS;
  segmentMs = 0;
  dot3DurationMs = 0;
  dot3Target = 0;
  mutDotOpacities = [
    0,
    0,
    0
  ];
  snapshot = {
    isActive: true,
    dotOpacities: this.mutDotOpacities,
    scale: 1,
    opacity: 0
  };
  /**
  * 设置间奏区间并锚定演出时间
  *
  * @param interlude 间奏起止时间
  * @param currentTime 当前播放时间，用于把演出重锚到该时刻；未传入时使用间奏起点
  * @param forceReset 是否强制重建演出，如跳转播放进度或重建歌词视图时
  * @param anchorLineIndex 间奏锚定的歌词行索引
  * @returns 本次间奏是否有足够时长显示间奏点
  */
  setInterlude(interlude, currentTime, forceReset = false, anchorLineIndex = 0) {
    const [startTime, endTime] = interlude;
    const isSameInterlude = this.startTime === startTime && this.endTime === endTime;
    if (!forceReset && isSameInterlude && this.phase !== "fading") return this.phase === "performing";
    this.cancelFadeOut();
    this.startTime = startTime;
    this.endTime = endTime;
    this.currentTime = currentTime ?? startTime;
    if (forceReset) {
      this.anchorTime = this.currentTime;
      this.delayEndMs = ENTER_HOLD_MS;
    } else {
      this.anchorTime = startTime;
      this.delayEndMs = anchorLineIndex === -1 ? 0 : ENTER_HOLD_MS;
    }
    const bodyMs = Math.max(0, Duration.asMillis(MediaTime.since(endTime, this.anchorTime))) - this.delayEndMs - EXIT_TOTAL_MS;
    if (bodyMs < DOT_ENTER_TOTAL_MS) {
      this.hidePerformance();
      return false;
    }
    this.bodyEndMs = this.delayEndMs + bodyMs;
    this.totalEndMs = this.bodyEndMs + EXIT_TOTAL_MS;
    let mode;
    if (bodyMs < FALLBACK_HOLD_THRESHOLD_MS) {
      mode = "fallback-hold";
      this.dot3Target = 1;
    } else {
      mode = "breathe";
      const breatheCycles = Math.max(1, Math.floor(bodyMs / BREATHE_BASE_PERIOD_MS));
      this.breathePeriodMs = bodyMs / breatheCycles;
      this.segmentMs = Math.round((bodyMs + DOT3_TRAILING_MS) / DOT_COUNT);
      this.dot3DurationMs = bodyMs - this.segmentMs * 2;
      this.dot3Target = this.dot3DurationMs / this.segmentMs;
    }
    this.enterPerforming(mode);
    return true;
  }
  /**
  * 清空间奏区间并终止当前演出
  *
  * 与 {@link dismiss} 的区别在于本方法会一并抹去区间状态，
  * 使此后重新进入同一间奏区间时能够重新演出
  *
  * @param immediate 是否立即隐藏而非淡出
  */
  clearInterlude(immediate = false) {
    this.startTime = MediaTime.ZERO;
    this.endTime = MediaTime.ZERO;
    this.dismiss(immediate);
  }
  /**
  * 结束间奏点演出，默认使用 150ms 淡出
  * @param immediate 是否立即隐藏
  */
  dismiss(immediate = false) {
    if (this.phase === "idle") return;
    if (immediate || !this.playing) {
      this.cancelFadeOut();
      this.hidePerformance();
      return;
    }
    if (this.phase === "fading") return;
    if (this.snapshot.opacity <= 0) {
      this.hidePerformance();
      return;
    }
    this.enterFading();
  }
  /**
  * 设置间奏点的变换位置并立即刷新一次
  * @param left 横向位置
  * @param top 纵向位置
  * @param immediate 是否绕过弹簧直接跳转到目标位置，用于触摸拖动等需要跟手的场景
  */
  setTransform(left = this.left, top = this.top, immediate = false) {
    this.left = left;
    this.top = top;
    if (!immediate && this.phase !== "idle" && !this.shouldSnapPosY) this.posY.setTargetPosition(top);
    else {
      this.shouldSnapPosY = false;
      this.posY.setPosition(top);
    }
    this.update();
  }
  pause() {
    this.playing = false;
    if (this.phase === "fading") this.hidePerformance();
  }
  resume() {
    this.playing = true;
  }
  /**
  * 把演出时钟对齐到指定的媒体时间，由宿主每次推送播放进度时调用
  */
  syncClock(time) {
    this.currentTime = time;
  }
  /**
  * 逐帧推进演出并把当前帧交给子类渲染
  * @param delta 距离上一次调用的物理时长
  */
  update(delta = Duration.ZERO) {
    if (this.phase === "idle") return;
    if (this.phase === "fading") {
      this.updateFadeOut(delta);
      return;
    }
    if (this.playing) this.currentTime = MediaTime.add(this.currentTime, delta);
    const elapsed = Duration.max(Duration.ZERO, MediaTime.since(this.currentTime, this.anchorTime));
    const snapshot = this.resolveSnapshot(elapsed);
    this.posY.update(delta);
    this.render(snapshot, this.left, this.posY.getCurrentPosition());
    if (!snapshot.isActive) this.enterIdle();
  }
  /**
  * 释放演出状态
  */
  dispose() {
    this.dismiss(true);
  }
  /**
  * 进入演出阶段并确定编排方式
  *
  * 演出重建后的第一帧位置由外部重新给出，不参与弹簧过渡，
  * 因此一并重置 {@link shouldSnapPosY}
  */
  enterPerforming(mode) {
    this.mode = mode;
    this.phase = "performing";
    this.shouldSnapPosY = true;
  }
  /**
  * 进入淡出阶段，冻结当前帧的不透明度作为衰减起点
  */
  enterFading() {
    this.fadeElapsedMs = 0;
    this.fadeInitialOpacity = this.snapshot.opacity;
    this.phase = "fading";
  }
  /**
  * 结束演出，回到既不推进时钟也不渲染的静止状态
  */
  enterIdle() {
    this.phase = "idle";
  }
  /**
  * 取消正在进行的淡出
  *
  * 只清掉淡出阶段，演出阶段保持原样，随后的收尾仍需据此判断
  * 是否有可见内容要派发隐藏快照
  */
  cancelFadeOut() {
    if (this.phase === "fading") this.enterIdle();
  }
  /**
  * 演出被取消时立即隐藏渲染物并清空演出状态
  */
  hidePerformance() {
    const wasActive = this.phase !== "idle";
    this.enterIdle();
    if (wasActive) this.render(HIDDEN_SNAPSHOT, this.left, this.posY.getCurrentPosition());
  }
  /**
  * 写入三颗圆点当前帧的不透明度
  *
  * 最终不透明度由点亮分数映射的透明度与各圆点的错峰入场系数相乘得到
  *
  * @param internalMs 距演出开始的经过时间
  * @param fractions 三颗圆点各自的点亮分数（0~1）
  */
  writeDotOpacities(internalMs, fractions) {
    this.mutDotOpacities[0] = dotOpacity(fractions[0]) * dotEnterAlpha(0, internalMs);
    this.mutDotOpacities[1] = dotOpacity(fractions[1]) * dotEnterAlpha(1, internalMs);
    this.mutDotOpacities[2] = dotOpacity(fractions[2]) * dotEnterAlpha(2, internalMs);
  }
  /**
  * 物理淡出步进器
  */
  updateFadeOut(delta) {
    this.fadeElapsedMs += Duration.asMillis(delta);
    const progress = clamp01(this.fadeElapsedMs / DISMISS_FADE_MS);
    if (progress >= 1) {
      this.hidePerformance();
      return;
    }
    this.snapshot.opacity = this.fadeInitialOpacity * (1 - exitFadeEasing(progress));
    this.snapshot.isActive = true;
    this.posY.update(delta);
    this.render(this.snapshot, this.left, this.posY.getCurrentPosition());
  }
  /**
  * 按经过时间求出该时刻的视觉状态
  *
  * @remarks 返回的快照对象是内部复用的同一引用，必须在当前帧内消费完毕
  * @param elapsed 距离本次演出时间锚点的经过时间
  */
  resolveSnapshot(elapsed) {
    const elapsedMs = Duration.asMillis(elapsed);
    if (elapsedMs >= this.totalEndMs) {
      this.snapshot.isActive = false;
      this.snapshot.scale = 1;
      this.snapshot.opacity = 0;
      this.mutDotOpacities[0] = 0;
      this.mutDotOpacities[1] = 0;
      this.mutDotOpacities[2] = 0;
      return this.snapshot;
    }
    this.snapshot.isActive = true;
    if (elapsedMs < this.delayEndMs) {
      this.snapshot.opacity = 0;
      this.snapshot.scale = 1;
      this.mutDotOpacities[0] = 0;
      this.mutDotOpacities[1] = 0;
      this.mutDotOpacities[2] = 0;
      return this.snapshot;
    }
    const internalMs = elapsedMs - this.delayEndMs;
    const fractionAt = (startDelay, duration, target) => computeDotFraction(startDelay, duration, internalMs, target);
    if (elapsedMs >= this.bodyEndMs) {
      const exitElapsedMs = elapsedMs - this.bodyEndMs;
      const fadeT = clamp01((exitElapsedMs - 750) / EXIT_FADE_MS);
      this.snapshot.opacity = enterOpacity(internalMs) * (1 - exitFadeEasing(fadeT));
      if (exitElapsedMs < EXIT_PHASE1_MS) this.snapshot.scale = 1 + exitPhase1Easing(exitElapsedMs / EXIT_PHASE1_MS) * 0.25;
      else {
        const phase2T = clamp01((exitElapsedMs - EXIT_PHASE1_MS) / EXIT_PHASE2_MS);
        this.snapshot.scale = BREATHE_MAX_SCALE - exitPhase2Easing(phase2T) * 0.85;
      }
      const trailing = clamp01(exitElapsedMs / DOT3_TRAILING_MS);
      this.writeDotOpacities(internalMs, [
        1,
        1,
        this.dot3Target + (1 - this.dot3Target) * trailing
      ]);
      return this.snapshot;
    }
    this.snapshot.opacity = enterOpacity(internalMs);
    if (this.mode === "fallback-hold") {
      this.snapshot.scale = 1;
      this.writeDotOpacities(internalMs, [
        1,
        1,
        1
      ]);
      return this.snapshot;
    }
    const progress = breathingProgress(internalMs % this.breathePeriodMs / this.breathePeriodMs);
    this.snapshot.scale = progress <= 0.5 ? 1 + progress / 0.5 * 0.25 : BREATHE_MAX_SCALE - (progress - 0.5) / 0.5 * 0.25;
    this.writeDotOpacities(internalMs, [
      fractionAt(0, this.segmentMs, 1),
      fractionAt(this.segmentMs, this.segmentMs, 1),
      fractionAt(this.segmentMs * 2, this.dot3DurationMs, this.dot3Target)
    ]);
    return this.snapshot;
  }
};
function breathingProgress(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const angle = 4 * Math.PI * t;
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  return t - 0.084 * s + 8e-3 * (1 - c) + 46e-4 * s * (c - s);
}
function dotOpacity(fraction) {
  return DOT_INACTIVE_OPACITY + 0.7 * clamp01(fraction);
}
function enterOpacity(internalMs) {
  return enterFadeEasing(clamp01(internalMs / ENTER_FADE_MS));
}
function dotEnterAlpha(index, internalMs) {
  const t = clamp01((internalMs - index * DOT_ENTER_STAGGER_MS) / DOT_ENTER_FADE_MS);
  return t * t;
}
function computeDotFraction(startDelay, duration, internalMs, target) {
  if (internalMs <= startDelay) return 0;
  const localT = (internalMs - startDelay) / duration;
  return lightingEasing(clamp01(localT)) * target;
}
var InterludeDotsEl = class extends InterludeDotsBase {
  element = document.createElement("div");
  dot0 = document.createElement("span");
  dot1 = document.createElement("span");
  dot2 = document.createElement("span");
  lastStyle = "";
  constructor() {
    super();
    this.element.className = lyric_player_module_default.interludeDots;
    this.element.dataset.amllRole = "interlude-dot-container";
    [
      this.dot0,
      this.dot1,
      this.dot2
    ].forEach((dot) => {
      dot.dataset.amllRole = "interlude-dot";
    });
    this.element.appendChild(this.dot0);
    this.element.appendChild(this.dot1);
    this.element.appendChild(this.dot2);
    this.element.style.opacity = "0";
  }
  getElement() {
    return this.element;
  }
  render(snapshot, left, top) {
    const curStyle = `transform:translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${snapshot.scale.toFixed(4)});opacity:${snapshot.opacity.toFixed(3)}`;
    this.dot0.style.opacity = snapshot.dotOpacities[0].toFixed(3);
    this.dot1.style.opacity = snapshot.dotOpacities[1].toFixed(3);
    this.dot2.style.opacity = snapshot.dotOpacities[2].toFixed(3);
    if (this.lastStyle !== curStyle) {
      this.element.setAttribute("style", curStyle);
      this.lastStyle = curStyle;
    }
  }
  dispose() {
    super.dispose();
    this.element.remove();
  }
};
var LyricLineGroupBase = class {
  mainLine;
  bgLine;
  posY = new Spring(0);
  bgSlideY = new Spring(-80);
  top = 0;
  delay = Duration.ZERO;
  isActive = false;
  opacity = 1;
  blur = 0;
  isBgFirst = false;
  /**
  * 指示当前歌词组是否处于亮度层活跃窗口内
  *
  * 由排版逻辑在状态变更时计算并同步。同一组的背景行与主行索引至多相差 1，共用同一判定结果。
  */
  inBrightnessWindow = true;
  isUiDirty = true;
  constructor(mainLine, bgLine) {
    this.mainLine = mainLine;
    this.bgLine = bgLine;
  }
  get startTime() {
    return MediaTime.fromMillis(this.mainLine.getLine().startTime);
  }
  get endTime() {
    return MediaTime.fromMillis(this.mainLine.getLine().endTime);
  }
  onLineSizeChange(size) {
    this.mainLine.onLineSizeChange(size);
    this.bgLine?.onLineSizeChange(size);
  }
  setTransform(top, immediate, delay, isActive, opacity, blur, inBrightnessWindow) {
    this.top = top;
    this.delay = delay;
    this.isActive = isActive;
    this.opacity = opacity;
    this.blur = blur;
    this.inBrightnessWindow = inBrightnessWindow;
    this.setLineTransformations(delay);
    const enableSpring = this.lyricPlayer.getEnableSpring();
    const hiddenSlideY = (this.lyricPlayer.getAlwaysPostpositionBackground() ? false : this.isBgFirst) ? 80 : -80;
    const isPlaying = this.lyricPlayer.getIsPlaying();
    const targetBgSlideY = isActive || !isPlaying ? 0 : hiddenSlideY;
    if (immediate || !enableSpring) {
      this.posY.setPosition(top);
      this.bgSlideY.setPosition(targetBgSlideY);
    } else {
      this.posY.setTargetPosition(top, delay);
      this.bgSlideY.setTargetPosition(targetBgSlideY, delay);
    }
    this.isUiDirty = true;
  }
  setLineTransformations(delay) {
    const enableScale = this.lyricPlayer.getEnableScale();
    const isPlaying = this.lyricPlayer.getIsPlaying();
    const renderMode = this.isActive ? LyricLineRenderMode.GRADIENT : LyricLineRenderMode.SOLID;
    const SCALE_ASPECT = enableScale ? 97 : 100;
    let mainScale = 100;
    if (!this.isActive && isPlaying) mainScale = SCALE_ASPECT;
    this.mainLine.setTransform(mainScale, 1, 0, delay, renderMode, this.inBrightnessWindow);
    let bgScale = 100;
    if (!this.isActive && isPlaying) bgScale = 75;
    this.bgLine?.setTransform(bgScale, 1, 0, delay, renderMode, this.inBrightnessWindow);
  }
  update(delta = Duration.ZERO, positionDelta = delta) {
    if (this.lyricPlayer.getEnableSpring()) {
      const posMoving = !this.posY.arrived();
      const bgMoving = !this.bgSlideY.arrived();
      this.posY.update(positionDelta);
      this.bgSlideY.update(delta);
      if (posMoving || bgMoving) this.isUiDirty = true;
    }
    this.mainLine.update(delta);
    this.bgLine?.update(delta);
  }
  commitChanges() {
    if (!this.isInRenderRange()) return;
    if (this.isUiDirty) {
      this.renderStyles();
      this.isUiDirty = false;
    }
    this.mainLine.commitChanges();
    this.bgLine?.commitChanges();
  }
  rebuildAllLines() {
    this.mainLine.rebuildElement();
    this.bgLine?.rebuildElement();
  }
  enable(time, shouldPlay) {
    this.mainLine.enable(time, shouldPlay);
    this.bgLine?.enable(time, shouldPlay);
  }
  disable() {
    this.mainLine.disable();
    this.bgLine?.disable();
  }
  dispose() {
    this.mainLine.dispose();
    this.bgLine?.dispose();
  }
};
var LyricLineGroup = class extends LyricLineGroupBase {
  lyricPlayer;
  element;
  bgWrapper;
  lastIsActive;
  lastBgHeight = 0;
  lastBgIsHidden;
  lastYNum = -9999;
  lastOpacityNum = -1;
  lastBlurNum = -1;
  lastBgSlideYNum = -9999;
  positionAnimation;
  positionSolver;
  positionAnimationOffset = 0;
  constructor(lyricPlayer, mainLine) {
    super(mainLine);
    this.lyricPlayer = lyricPlayer;
    this.element = document.createElement("div");
    this.element.className = lyric_player_module_default.lyricLineWrapper;
    this.element.dataset.amllRole = "line-wrapper";
    if (mainLine.getLine().isDuet) this.element.classList.add(lyric_player_module_default.isDuetWrapper);
    this.element.appendChild(mainLine.getElement());
    this.posY.setPosition(window.innerHeight * 2);
    lyricPlayer.resizeObserver.observe(this.element);
  }
  getElement() {
    return this.element;
  }
  isInRenderRange(includeOverscan = true) {
    const top = this.posY.getCurrentPosition();
    const index = this.lyricPlayer.lyricGroupIndexMap.get(this);
    const height = index === void 0 ? this.lyricPlayer.defaultLineHeight : this.lyricPlayer.getLineHeight(index);
    const viewportHeight = this.lyricPlayer.size[1];
    if (viewportHeight <= 0 || height <= 0) return false;
    const overscan = includeOverscan ? this.lyricPlayer.getOverscanPx() : 0;
    return top < viewportHeight + overscan && top + height > -overscan;
  }
  show() {
    if (!this.element.parentElement) {
      const playerEl = this.lyricPlayer.getElement();
      const groups = this.lyricPlayer.currentLyricGroups;
      const myIndex = groups.indexOf(this);
      let referenceNode = null;
      if (myIndex !== -1) {
        for (let i = myIndex + 1; i < groups.length; i++) if (groups[i].element.parentElement === playerEl) {
          referenceNode = groups[i].element;
          break;
        }
      }
      playerEl.insertBefore(this.element, referenceNode);
      this.lyricPlayer.resizeObserver.observe(this.element);
      if (this.bgWrapper) this.lyricPlayer.resizeObserver.observe(this.bgWrapper);
    }
    this.mainLine.show();
    this.bgLine?.show();
  }
  hide() {
    if (this.element.parentElement) {
      this.cancelPositionAnimation();
      this.mainLine.hide();
      this.bgLine?.hide();
      this.lyricPlayer.resizeObserver.unobserve(this.element);
      if (this.bgWrapper) this.lyricPlayer.resizeObserver.unobserve(this.bgWrapper);
      this.element.remove();
    }
  }
  setTransform(top, immediate, delay, isActive, opacity, blur, inBrightnessWindow) {
    if (!immediate) this.syncPositionAnimation();
    super.setTransform(top, immediate, delay, isActive, opacity, blur, inBrightnessWindow);
  }
  positionDelta(fallback) {
    const time = this.positionAnimation?.currentTime;
    if (!this.lyricPlayer.nativeLineMotion || this.positionSolver !== this.posY.currentSolver || !Number.isFinite(time)) return fallback;
    const elapsed = this.positionAnimationOffset + time - this.posY.currentTime * 1e3;
    return Duration.fromMillis(Math.max(0, elapsed));
  }
  syncPositionAnimation() {
    const delta = this.positionDelta(Duration.ZERO);
    if (Duration.asMillis(delta) > 0) this.posY.update(delta);
  }
  update(delta = Duration.ZERO) {
    super.update(delta, this.positionDelta(delta));
  }
  commitChanges() {
    if (this.isInRenderRange()) {
      this.show();
      super.commitChanges();
    } else this.hide();
  }
  onBgSizeChange(size) {
    if (!this.bgWrapper) return;
    this.bgLine?.onLineSizeChange(size);
    if (this.lastBgHeight !== size[1]) {
      this.lastBgHeight = size[1];
      this.lastBgSlideYNum = -9999;
      this.isUiDirty = true;
    }
  }
  addBgLine(bgLine) {
    if (this.bgLine) this.bgLine.dispose();
    if (this.bgWrapper) this.bgWrapper.remove();
    this.bgLine = bgLine;
    const bgStartTime = bgLine.getLine().words[0]?.startTime ?? bgLine.getLine().startTime;
    const mainStartTime = this.mainLine.getLine().words[0]?.startTime ?? this.mainLine.getLine().startTime;
    this.isBgFirst = bgStartTime < mainStartTime;
    if (this.mainLine.getLine().isDuet) {
      bgLine.getElement().classList.add(lyric_player_module_default.lyricDuetLine);
      this.element.classList.add(lyric_player_module_default.isDuetWrapper);
    }
    this.bgWrapper = document.createElement("div");
    this.bgWrapper.className = lyric_player_module_default.bgWrapper;
    this.bgWrapper.appendChild(bgLine.getElement());
    if (!this.lyricPlayer.getAlwaysPostpositionBackground() && this.isBgFirst) {
      this.bgWrapper.classList.add(lyric_player_module_default.bgWrapperTop);
      this.element.insertBefore(this.bgWrapper, this.mainLine.getElement());
      this.bgSlideY.setPosition(80);
    } else this.element.appendChild(this.bgWrapper);
    this.lyricPlayer.lyricGroupElementMap.set(this.bgWrapper, this);
    if (this.element.parentElement) this.lyricPlayer.resizeObserver.observe(this.bgWrapper);
    this.lastBgHeight = this.bgWrapper.clientHeight || 0;
  }
  cancelPositionAnimation() {
    this.positionSolver = void 0;
    if (!this.positionAnimation) return;
    this.positionAnimation.cancel();
    this.positionAnimation = void 0;
    this.lastYNum = -9999;
  }
  renderPosition() {
    const spring = this.posY;
    const solver = spring.currentSolver;
    const canAnimate = this.lyricPlayer.nativeLineMotion && this.lyricPlayer.getEnableSpring();
    if (canAnimate && this.positionAnimation && this.positionSolver === solver) return;
    if (this.positionAnimation) this.cancelPositionAnimation();
    const currentY = spring.getCurrentPosition();
    const newSolver = canAnimate && this.positionSolver !== solver;
    this.positionSolver = canAnimate ? solver : void 0;
    if (newSolver && Math.abs(currentY - spring.targetPosition) >= 0.01) {
      const frames = [{ transform: `translateY(${currentY.toFixed(1)}px)` }];
      const step = 1 / 120;
      // Sample AMLL's own solver, including the velocity inherited on retarget.
      for (let index = 1; index <= 240; index++) {
        const time = spring.currentTime + index * step;
        const y = solver(time);
        if (Math.abs(spring.targetPosition - y) < 0.01 && Math.abs(spring.getV(time)) < 0.01 && Math.abs(spring.getV2(time)) < 0.01) {
          const target = `translateY(${spring.targetPosition.toFixed(1)}px)`;
          frames.push({ transform: target });
          try {
            const animation = auroraAmllAnimate(this.element, frames, {
              duration: index * step * 1e3,
              id: "aurora-amll-line-spring"
            });
            if (animation.timeline?.currentTime != null) animation.startTime = animation.timeline.currentTime;
            this.element.style.transform = target;
            this.positionAnimation = animation;
            this.positionAnimationOffset = spring.currentTime * 1e3;
            this.lastYNum = spring.targetPosition;
            return;
          } catch (_) {
            break;
          }
        }
        frames.push({ transform: `translateY(${y.toFixed(1)}px)` });
      }
    }
    if (Math.abs(currentY - this.lastYNum) >= 1e-3) {
      this.lastYNum = currentY;
      this.element.style.transform = `translateY(${currentY.toFixed(1)}px)`;
    }
  }
  renderStyles() {
    const style = this.element.style;
    this.renderPosition();
    if (Math.abs(this.opacity - this.lastOpacityNum) >= 0.05) {
      this.lastOpacityNum = this.opacity;
      style.opacity = String(this.opacity);
    }
    const blurVal = Math.min(5, this.blur);
    if (Math.abs(blurVal - this.lastBlurNum) >= 0.05) {
      this.lastBlurNum = blurVal;
      style.filter = `blur(${blurVal.toFixed(2)}px)`;
    }
    if (this.bgWrapper) {
      if (this.lastIsActive !== this.isActive) {
        this.lastIsActive = this.isActive;
        this.bgWrapper.classList.toggle(lyric_player_module_default.bgWrapperActive, this.isActive);
      }
      const bgStyle = this.bgWrapper.style;
      const slideY = this.bgSlideY.getCurrentPosition();
      if (Math.abs(slideY - this.lastBgSlideYNum) >= 1e-3) {
        this.lastBgSlideYNum = slideY;
        const activeProgress = clamp01(1 - Math.abs(slideY) / 80);
        const scaleStr = (0.8 + activeProgress * 0.2).toFixed(3);
        const shouldBgFirst = !this.lyricPlayer.getAlwaysPostpositionBackground() && this.isBgFirst;
        const translateYPx = slideY / 100 * this.lastBgHeight;
        if (shouldBgFirst) bgStyle.marginTop = `${(-this.lastBgHeight * (1 - activeProgress)).toFixed(1)}px`;
        else bgStyle.marginTop = "";
        bgStyle.transform = `translateY(${translateYPx.toFixed(1)}px) scale(${scaleStr})`;
        const isHidden = Math.abs(slideY - (shouldBgFirst ? 80 : -80)) < 0.1 && !this.isActive;
        if (this.lastBgIsHidden !== isHidden) {
          this.lastBgIsHidden = isHidden;
          this.bgWrapper.classList.toggle(lyric_player_module_default.bgWrapperHidden, isHidden);
        }
      }
    }
  }
  dispose() {
    this.cancelPositionAnimation();
    super.dispose();
    this.lyricPlayer.resizeObserver.unobserve(this.element);
    if (this.bgWrapper) {
      this.lyricPlayer.lyricGroupElementMap.delete(this.bgWrapper);
      this.lyricPlayer.resizeObserver.unobserve(this.bgWrapper);
    }
    this.element.remove();
  }
};
var isCJK = (char) => {
  return /^[\p{Unified_Ideograph}\u0800-\u9FFC]+$/u.test(char);
};
var LyricLineBase = class extends EventTarget {
  top = 0;
  scale = 1;
  blur = 0;
  opacity = 1;
  delay = Duration.ZERO;
  isUiDirty = true;
  lineTransforms = { scale: new Spring(100) };
  /**
  * 用于 CJK 词语边界检测的分词器
  */
  static wordSegmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(void 0, { granularity: "word" }) : null;
  /**
  * Unicode 标准的全局 Grapheme Cluster 分词器
  * 用于正确处理 emoji、复合字符等
  */
  static graphemeSegmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : null;
  setTransform(scale = this.scale, opacity = this.opacity, blur = this.blur, delay = Duration.ZERO, _mode = LyricLineRenderMode.SOLID, _inBrightnessWindow = true) {
    this.scale = scale;
    this.opacity = opacity;
    this.blur = blur;
    this.delay = delay;
    this.isUiDirty = true;
  }
  rebuildElement() {
  }
  /**
  * 判定歌词是否可以应用强调辉光效果
  *
  * 果子在对辉光效果的解释是一种强调（emphasized）效果
  *
  * 条件是一个单词时长大于等于 1s 且长度小于等于 7
  *
  * @param word 单词
  * @returns 是否可以应用强调辉光效果
  */
  static shouldEmphasize(word) {
    if (isCJK(word.word)) return word.endTime - word.startTime >= 1e3;
    return word.endTime - word.startTime >= 1e3 && word.word.trim().length <= 7 && word.word.trim().length > 1;
  }
  dispose() {
  }
};
var OVERFLOW_PENALTY_MULTIPLIER = 1e3;
var CJK_BREAK_PENALTY_RATIO = 0.15;
var NORMAL_BREAK_PENALTY_RATIO = 0.5;
var SPACE_BREAK_REWARD_RATIO = 0.4;
var PUNCTUATION_BREAK_REWARD_RATIO = 0.6;
var PUNCTUATION_REGEX = /[,;:!?，。；：！？、）】》」』’”)[\]}>~…]$/;
function calcBalancedBreaks(children, containerWidth, fullText, segmenter) {
  const n = children.length;
  if (n === 0 || containerWidth <= 0) return [];
  const cjkBoundaries = /* @__PURE__ */ new Set();
  let offset = 0;
  for (const { segment, isWordLike } of segmenter.segment(fullText)) {
    if (offset > 0 && isWordLike) {
      if ([...segment].some((ch) => isCJK(ch))) cjkBoundaries.add(offset);
    }
    offset += segment.length;
  }
  const charOffsets = new Int32Array(n + 1);
  const prefixWidth = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    charOffsets[i + 1] = charOffsets[i] + children[i].text.length;
    prefixWidth[i + 1] = prefixWidth[i] + children[i].width;
  }
  if (prefixWidth[n] <= containerWidth) return [];
  const dp = new Float64Array(n + 1).fill(Number.POSITIVE_INFINITY);
  const nextBreak = new Int32Array(n + 1).fill(-1);
  dp[n] = 0;
  const PENALTY_CJK = (containerWidth * CJK_BREAK_PENALTY_RATIO) ** 2;
  const PENALTY_NORMAL = (containerWidth * NORMAL_BREAK_PENALTY_RATIO) ** 2;
  for (let i = n - 1; i >= 0; i--) for (let j = i + 1; j <= n; j++) {
    const w = prefixWidth[j] - prefixWidth[i];
    let lineCost = 0;
    if (w > containerWidth) {
      if (j === i + 1) lineCost = (w - containerWidth) ** 2 * OVERFLOW_PENALTY_MULTIPLIER;
      else continue;
    } else lineCost = (containerWidth - w) ** 2;
    let breakPenalty = 0;
    if (j < n) {
      const prevChild = children[j - 1];
      if (PUNCTUATION_REGEX.test(prevChild.text)) breakPenalty = -((containerWidth * PUNCTUATION_BREAK_REWARD_RATIO) ** 2);
      else if (prevChild.isSpace) breakPenalty = -((containerWidth * SPACE_BREAK_REWARD_RATIO) ** 2);
      else if (cjkBoundaries.has(charOffsets[j])) breakPenalty = PENALTY_CJK;
      else breakPenalty = PENALTY_NORMAL;
    }
    const totalCost = lineCost + breakPenalty + dp[j];
    if (totalCost < dp[i]) {
      dp[i] = totalCost;
      nextBreak[i] = j;
    }
  }
  const breaks = [];
  let curr = 0;
  while (curr < n) {
    curr = nextBreak[curr];
    if (curr > 0 && curr < n) breaks.push(curr);
  }
  return breaks;
}
var sharedCanvasCtx = null;
function getMeasurementContext() {
  if (!sharedCanvasCtx) sharedCanvasCtx = document.createElement("canvas").getContext("2d");
  return sharedCanvasCtx;
}
var LineBalancer = class {
  mainElement;
  isBalancing = false;
  lastBalancedContainerWidth = -1;
  constructor(mainElement) {
    this.mainElement = mainElement;
  }
  balanceLineBreaks(isNonDynamic, hasSplittedWords, wordSegmenter, mainStyle) {
    if (this.isBalancing || !this.mainElement) return;
    const computedStyle = mainStyle ?? getComputedStyle(this.mainElement);
    const containerWidth = this.computeContainerWidth(computedStyle);
    if (containerWidth <= 0) return;
    if (isNonDynamic) {
      this.balanceNonDynamicLineBreaks(containerWidth, computedStyle, wordSegmenter);
      return;
    }
    if (!hasSplittedWords) return;
    this.balanceDynamicLineBreaks(containerWidth, wordSegmenter);
  }
  /**
  * 计算换行平衡所使用的容器可用宽度
  *
  * 调用方在判断换行输入是否变更时可复用此计算逻辑，以确保与
  * {@link balanceLineBreaks} 内部的计算标准保持严格一致
  * @returns 容器宽度减去左右内边距。若容器尚未完成布局，返回值可能为负值或零
  * @param mainStyle 调用方预先获取的的主歌词行计算样式。未提供时会自行读取
  */
  getContainerWidth(mainStyle) {
    if (!this.mainElement) return 0;
    return this.computeContainerWidth(mainStyle ?? getComputedStyle(this.mainElement));
  }
  computeContainerWidth(computedStyle) {
    const paddingLeft = Number.parseFloat(computedStyle.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(computedStyle.paddingRight) || 0;
    return this.mainElement.clientWidth - paddingLeft - paddingRight;
  }
  reset() {
    this.lastBalancedContainerWidth = -1;
  }
  executeLineBalance(containerWidth, adapter, wordSegmenter) {
    const existingBrs = this.mainElement.querySelectorAll("br");
    if (containerWidth === this.lastBalancedContainerWidth && existingBrs.length > 0) return;
    adapter.resetDOM();
    const prevWhiteSpace = this.mainElement.style.whiteSpace;
    this.mainElement.style.whiteSpace = "nowrap";
    const parentElement = this.mainElement.parentElement;
    const transformedAncestors = [];
    let lockAcquired = false;
    try {
      for (const ancestor of [parentElement, parentElement?.parentElement]) {
        const transform = ancestor?.style.transform;
        if (ancestor && transform && transform !== "none") {
          transformedAncestors.push([ancestor, transform]);
          ancestor.style.transform = "none";
        }
      }
      const { childInfos, fullText } = adapter.buildChildInfos();
      let layoutWidth = childInfos.reduce((sum, c) => sum + c.width, 0);
      if (adapter.needsCalibration) {
        const range = document.createRange();
        range.selectNodeContents(this.mainElement);
        const visualWidth = range.getBoundingClientRect().width;
        if (layoutWidth > 0 && visualWidth > 0) {
          const scale = visualWidth / layoutWidth;
          for (const info of childInfos) info.width *= scale;
        }
        layoutWidth = visualWidth;
      }
      const safeContainerWidth = Math.max(1, containerWidth);
      if (layoutWidth <= safeContainerWidth) {
        this.lastBalancedContainerWidth = containerWidth;
        return;
      }
      const breaks = calcBalancedBreaks(childInfos, safeContainerWidth, fullText, wordSegmenter);
      if (breaks.length === 0) {
        this.lastBalancedContainerWidth = containerWidth;
        return;
      }
      this.isBalancing = true;
      lockAcquired = true;
      adapter.applyBreaks(breaks, childInfos);
      this.lastBalancedContainerWidth = containerWidth;
      this.isBalancing = false;
    } finally {
      this.mainElement.style.whiteSpace = prevWhiteSpace;
      for (const [ancestor, original] of transformedAncestors.reverse()) ancestor.style.transform = original;
      if (lockAcquired) this.isBalancing = false;
    }
  }
  balanceDynamicLineBreaks(containerWidth, wordSegmenter) {
    const infoToNode = [];
    this.executeLineBalance(containerWidth, {
      resetDOM: () => {
        this.mainElement.querySelectorAll("br").forEach((br) => {
          br.remove();
        });
      },
      buildChildInfos: () => {
        infoToNode.length = 0;
        const childNodes = Array.from(this.mainElement.childNodes);
        const childInfos = [];
        const range = document.createRange();
        for (const node of childNodes) if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent ?? "";
          if (text.length === 0) continue;
          range.selectNodeContents(node);
          childInfos.push({
            width: range.getBoundingClientRect().width,
            text,
            isSpace: text.trim().length === 0
          });
          infoToNode.push(node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node;
          const rect = el.getBoundingClientRect();
          const elStyle = getComputedStyle(el);
          const marginLeft = Number.parseFloat(elStyle.marginLeft) || 0;
          const marginRight = Number.parseFloat(elStyle.marginRight) || 0;
          childInfos.push({
            width: clampPositive(rect.width + marginLeft + marginRight),
            text: el.textContent ?? "",
            isSpace: false
          });
          infoToNode.push(node);
        }
        return {
          childInfos,
          fullText: childInfos.map((c) => c.text).join("")
        };
      },
      applyBreaks: (breaks) => {
        for (let i = breaks.length - 1; i >= 0; i--) {
          const breakIndex = breaks[i];
          if (breakIndex >= 0 && breakIndex < infoToNode.length) this.mainElement.insertBefore(document.createElement("br"), infoToNode[breakIndex]);
        }
      },
      needsCalibration: false
    }, wordSegmenter);
  }
  balanceNonDynamicLineBreaks(containerWidth, computedStyle, wordSegmenter) {
    const fullText = this.mainElement.textContent ?? "";
    if (fullText.trim().length === 0) return;
    this.executeLineBalance(containerWidth, {
      resetDOM: () => {
        this.mainElement.replaceChildren();
        this.mainElement.textContent = fullText;
      },
      buildChildInfos: () => {
        const ctx = getMeasurementContext();
        if (!ctx) {
          console.debug("Canvas 2D context is not supported, skipping line balancing");
          return {
            childInfos: [],
            fullText
          };
        }
        ctx.font = `${computedStyle.fontWeight} ${computedStyle.fontSize} ${computedStyle.fontFamily}`;
        if ("letterSpacing" in ctx) ctx.letterSpacing = computedStyle.letterSpacing !== "normal" ? computedStyle.letterSpacing : "0px";
        if ("wordSpacing" in ctx) ctx.wordSpacing = computedStyle.wordSpacing !== "normal" ? computedStyle.wordSpacing : "0px";
        const childInfos = [];
        for (const { segment } of wordSegmenter.segment(fullText)) childInfos.push({
          width: ctx.measureText(segment).width,
          text: segment,
          isSpace: segment.trim().length === 0
        });
        return {
          childInfos,
          fullText
        };
      },
      applyBreaks: (breaks, childInfos) => {
        this.mainElement.replaceChildren();
        const breakSet = new Set(breaks);
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < childInfos.length; i++) {
          if (breakSet.has(i)) fragment.appendChild(document.createElement("br"));
          fragment.appendChild(document.createTextNode(childInfos[i].text));
        }
        this.mainElement.appendChild(fragment);
      },
      needsCalibration: true
    }, wordSegmenter);
  }
};
var SPLIT_WHITESPACE_RE = /(\s+)/;
var WHITESPACE_RE = /\s/g;
function chunkAndSplitLyricWords(words) {
  const result = [];
  let currentGroup = [];
  const flushGroup = () => {
    if (currentGroup.length > 0) {
      result.push(currentGroup.length === 1 ? currentGroup[0] : [...currentGroup]);
      currentGroup = [];
    }
  };
  const processAtom = (atom) => {
    const isSpace = atom.word.trim().length === 0;
    const hasRuby = (atom.ruby?.length ?? 0) > 0;
    const isCJKChar = isCJK(atom.word);
    if (!isSpace && !hasRuby && !isCJKChar) currentGroup.push(atom);
    else {
      flushGroup();
      result.push(atom);
    }
  };
  for (const w of words) {
    const content = w.word.trim();
    const isSpace = content.length === 0;
    const romanWord = w.romanWord ?? "";
    const obscene = w.obscene ?? false;
    const hasRuby = (w.ruby?.length ?? 0) > 0;
    if (isSpace) {
      processAtom({
        ...w,
        obscene
      });
      continue;
    }
    if (hasRuby) {
      const leadingSpaceMatch = w.word.match(/^\s+/);
      const trailingSpaceMatch = w.word.match(/\s+$/);
      const leadingSpace = leadingSpaceMatch ? leadingSpaceMatch[0] : "";
      const trailingSpace = trailingSpaceMatch ? trailingSpaceMatch[0] : "";
      if (leadingSpace) processAtom({
        word: leadingSpace,
        romanWord: "",
        startTime: w.startTime,
        endTime: w.startTime,
        obscene
      });
      processAtom({
        ...w,
        word: content,
        obscene
      });
      if (trailingSpace) processAtom({
        word: trailingSpace,
        romanWord: "",
        startTime: w.endTime,
        endTime: w.endTime,
        obscene
      });
      continue;
    }
    const parts = w.word.split(SPLIT_WHITESPACE_RE).filter((p2) => p2.length > 0);
    const totalLength = w.word.replace(WHITESPACE_RE, "").length || 1;
    const timePerUnit = (w.endTime - w.startTime) / totalLength;
    const wordParts = w.word.trim().split(/\s+/).filter((p2) => p2.length > 0);
    const romanTrimmed = romanWord.trim();
    const romanParts = romanTrimmed.length > 0 ? romanTrimmed.split(/\s+/).filter((p2) => p2.length > 0) : [];
    const isMatched = wordParts.length > 0 && wordParts.length === romanParts.length;
    let currentOffset = 0;
    let nonSpaceIndex = 0;
    for (const part of parts) {
      if (!part.trim()) {
        const startTime = w.startTime + currentOffset * timePerUnit;
        processAtom({
          word: part,
          romanWord: "",
          startTime,
          endTime: startTime,
          obscene
        });
        continue;
      }
      let partRomanWord = "";
      if (romanParts.length > 0) {
        if (isMatched) partRomanWord = romanParts[nonSpaceIndex] ?? "";
        else if (nonSpaceIndex === 0) partRomanWord = romanWord;
      }
      nonSpaceIndex++;
      if (isCJK(part) && part.length > 1 && romanTrimmed.length === 0) {
        const chars = part.split("");
        for (const char of chars) {
          const startTime = w.startTime + currentOffset * timePerUnit;
          processAtom({
            word: char,
            romanWord: "",
            startTime,
            endTime: startTime + timePerUnit,
            obscene
          });
          currentOffset += 1;
        }
      } else {
        const partRealLen = part.length;
        const startTime = w.startTime + currentOffset * timePerUnit;
        const duration = partRealLen * timePerUnit;
        processAtom({
          word: part,
          romanWord: partRomanWord,
          startTime,
          endTime: startTime + duration,
          obscene
        });
        currentOffset += partRealLen;
      }
    }
  }
  flushGroup();
  return result;
}
function createMatrix4() {
  return [
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1
  ];
}
function scaleMatrix4(m, scale = 1, origin = {
  x: 0,
  y: 0
}) {
  const [ox, oy] = [origin.x, origin.y];
  return [
    m[0] * scale,
    m[1] * scale,
    m[2] * scale,
    m[3],
    m[4] * scale,
    m[5] * scale,
    m[6] * scale,
    m[7],
    m[8] * scale,
    m[9] * scale,
    m[10] * scale,
    m[11],
    m[12] - ox * scale + ox,
    m[13] - oy * scale + oy,
    m[14],
    m[15]
  ];
}
function matrix4ToCSS(m, fractionDigits = 4) {
  const format = (n, _) => n.toFixed(fractionDigits);
  return `matrix3d(${m.map(format).join(", ")})`;
}
var ANIMATION_FRAME_QUANTITY = 32;
var norNum = (min2, max2) => (x) => clamp01((x - min2) / (max2 - min2));
var EMP_EASING_MID = 0.5;
var beginNum = norNum(0, EMP_EASING_MID);
var endNum = norNum(EMP_EASING_MID, 1);
var bezIn = bezier(0.2, 0.4, 0.58, 1);
var bezOut = bezier(0.3, 0, 0.58, 1);
var makeEmpEasing = (mid) => {
  return (x) => x < mid ? bezIn(beginNum(x)) : 1 - bezOut(endNum(x));
};
var empEasing = makeEmpEasing(EMP_EASING_MID);
function createEmphasizeAnimation(options) {
  const params = calculateEmphasizeParams(options);
  const totalChars = options.characterElements.length;
  const result = [];
  options.characterElements.forEach((el, i) => {
    const wordDe = params.de + params.du / 2.5 / params.anchorCharCount * i;
    result.push(...createCharGlowAnimations(el, i, totalChars, wordDe, params));
    result.push(createCharFloatAnimation(el, wordDe, options.isBG, params));
  });
  return result;
}
function calculateEmphasizeParams(options) {
  const { duration, delay, rubyCharCount, characterElements, isLastWord } = options;
  const de = clampPositive(delay);
  let du = Math.max(1e3, duration);
  const anchorCharCount = rubyCharCount > 0 ? rubyCharCount : Math.max(1, characterElements.length);
  let amount = du / 2e3;
  amount = amount > 1 ? Math.sqrt(amount) : amount ** 3;
  let blur = du / 3e3;
  blur = blur > 1 ? Math.sqrt(blur) : blur ** 3;
  amount *= 0.6;
  blur *= 0.5;
  if (isLastWord) {
    amount *= 1.6;
    blur *= 1.5;
    du *= 1.2;
  }
  amount = Math.min(1.2, amount);
  blur = Math.min(0.8, blur);
  return {
    amount,
    blur,
    du,
    de,
    anchorCharCount,
    animateDu: Number.isFinite(du) ? du : 0
  };
}
function generateGlowKeyframes(charIndex, totalChars, amount, blur) {
  return new Array(ANIMATION_FRAME_QUANTITY).fill(0).map((_, j) => {
    const x = (j + 1) / ANIMATION_FRAME_QUANTITY;
    const transX = empEasing(x);
    const glowLevel = transX * blur;
    const mat = scaleMatrix4(createMatrix4(), 1 + transX * 0.1 * amount);
    const offsetX = -transX * 0.03 * amount * (totalChars / 2 - charIndex);
    const offsetY = -transX * 0.025 * amount;
    return {
      offset: x,
      transform: `${matrix4ToCSS(mat, 4)} translate(${offsetX}em, ${offsetY}em)`,
      textShadow: `0 0 ${Math.min(0.3, blur * 0.3)}em rgba(255, 255, 255, ${glowLevel})`
    };
  });
}
function generateFloatKeyframes(isBG) {
  return new Array(ANIMATION_FRAME_QUANTITY).fill(0).map((_, j) => {
    const x = (j + 1) / ANIMATION_FRAME_QUANTITY;
    let y = Math.sin(x * Math.PI);
    let up = 0.05;
    if (isBG) {
      y *= 2;
      up *= 2;
    }
    return {
      offset: x,
      transform: `translateY(${-(y * 0.05 + x * up)}em)`
    };
  });
}
function createCharGlowAnimations(el, charIndex, totalChars, wordDelay, params) {
  const frames = generateGlowKeyframes(charIndex, totalChars, params.amount, params.blur);
  const timing = {
    duration: params.animateDu,
    delay: Number.isFinite(wordDelay) ? wordDelay : 0,
    fill: "both"
  };
  const id = `emphasize-word-${el.textContent}-${charIndex}`;
  // Keep the transform eligible for compositing while the shadow repaints.
  const transform = auroraAmllAnimate(el, frames.map(({ offset, transform }) => ({ offset, transform })), { ...timing, id });
  const shadow = auroraAmllAnimate(el, frames.map(({ offset, textShadow }) => ({ offset, textShadow })), { ...timing, id: `${id}-shadow` });
  for (const animation of [transform, shadow]) {
    animation.onfinish = () => {
      if (animation.playState === "finished") animation.pause();
    };
    if (auroraAmllNativeAnimate) animation.cancel();
    else animation.pause();
  }
  return [transform, shadow];
}
function createCharFloatAnimation(el, wordDelay, isBG, params) {
  const frames = generateFloatKeyframes(isBG);
  const float = auroraAmllAnimate(el, frames, {
    duration: params.animateDu * 1.4,
    delay: Number.isFinite(wordDelay) ? wordDelay : 0,
    id: "emphasize-word-float",
    iterations: 1,
    composite: "add",
    fill: "both"
  });
  float.onfinish = () => {
    if (float.playState === "finished") float.pause();
  };
  if (auroraAmllNativeAnimate) float.cancel();
  else float.pause();
  return float;
}
function createFloatAnimation(wordEl, options) {
  const { word, lineStartTime, isBG } = options;
  const delay = word.startTime - lineStartTime;
  const duration = Math.max(1e3, word.endTime - word.startTime);
  let up = 0.05;
  if (isBG) up *= 2;
  const a = auroraAmllAnimate(wordEl, [{ transform: "translateY(0px)" }, { transform: `translateY(${-up}em)` }], {
    duration: Number.isFinite(duration) ? duration : 0,
    delay: Number.isFinite(delay) ? delay : 0,
    id: "float-word",
    fill: "both",
    easing: "ease-out"
  });
  if (auroraAmllNativeAnimate) a.cancel();
  else a.pause();
  return a;
}
var bright = "rgb(0 0 0 / var(--bright-mask-alpha, 1))";
var dark = "rgb(0 0 0 / var(--dark-mask-alpha, 1))";
function generateFadeGradient(width) {
  const totalAspect = 2 + width;
  const halfFadePercent = width / totalAspect * 50;
  const leftPercent = 50 - halfFadePercent;
  const rightPercent = 50 + halfFadePercent;
  return [`linear-gradient(to right, ${bright} ${leftPercent}%, ${dark} ${rightPercent}%)`, totalAspect];
}
var CalcMaskAnimator = class {
  words;
  context;
  constructor(words, context) {
    this.words = words;
    this.context = context;
  }
  apply() {
    for (const word of this.words) {
      const { mainElement: wordEl, width: textWidth, padding: paddingLeft, height, startTime, endTime } = word;
      const totalWordWidth = textWidth + paddingLeft * 2;
      const fadeWidth = height * this.context.wordFadeWidth;
      const [maskImage, totalAspect] = generateFadeGradient(fadeWidth / totalWordWidth);
      const totalAspectStr = `${totalAspect * 100}% 100%`;
      const speed = textWidth / Math.max(Math.abs(endTime - startTime), 1);
      const startPos = paddingLeft - totalWordWidth - fadeWidth / 2;
      const maskPos = `clamp(${-totalWordWidth - fadeWidth}px, ${startPos}px + (var(--amll-player-time) - ${startTime}) * ${speed}px, 0px) 0px`;
      Object.assign(wordEl.style, {
        maskImage,
        webkitMaskImage: maskImage,
        maskRepeat: "no-repeat",
        webkitMaskRepeat: "no-repeat",
        maskSize: totalAspectStr,
        webkitMaskSize: totalAspectStr,
        maskPosition: maskPos,
        webkitMaskPosition: maskPos
      });
    }
  }
  setCurrentTime(_timeRelative, _isPlaying) {
  }
  pause() {
  }
  resume() {
  }
  dispose() {
    for (const word of this.words) {
      const wordEl = word.mainElement;
      if (wordEl) ["mask", "-webkit-mask"].forEach((prop) => {
        wordEl.style.removeProperty(prop);
      });
    }
  }
};
const WORD_EFFECT_LOOKAHEAD_MS = 140;
var WebMaskAnimator = class {
  words;
  context;
  animations = [];
  maskBounds = new WeakMap();
  pendingMasks = [];
  sweepStart = null;
  totalFadeDuration;
  constructor(words, context) {
    this.words = words;
    this.context = context;
    this.totalFadeDuration = this.context.lineEndTime - this.context.lineStartTime;
  }
  apply() {
    this.buildAnimations();
  }
  setCurrentTime(timeRelative, isPlaying) {
    const t = Math.min(this.totalFadeDuration, Math.max(0, timeRelative));
    const now = this.animations[0]?.timeline?.currentTime;
    this.sweepStart = auroraAmllNativeAnimate && isPlaying && typeof now === "number" ? now - t : null;
    this.pendingMasks.length = 0;
    for (const a of this.animations) {
      const bounds = this.maskBounds.get(a);
      const endTime = bounds?.end ?? this.getAnimationEndTime(a);
      if (bounds && t >= endTime) {
        this.settleMask(a, bounds);
        continue;
      }
      if (bounds?.settled) {
        bounds.element.style.maskPosition = bounds.first;
        bounds.settled = false;
      }
      if (bounds && bounds.start > t + (isPlaying ? WORD_EFFECT_LOOKAHEAD_MS : 0)) {
        if (a.playState !== "idle") a.cancel();
        this.pendingMasks.push(bounds);
        continue;
      }
      a.currentTime = t;
      a.playbackRate = 1;
      if (isPlaying && t < endTime) {
        a.play();
        if (this.sweepStart !== null) a.startTime = this.sweepStart;
      } else a.pause();
    }
    this.pendingMasks.sort((a, b) => a.start - b.start);
  }
  advance(timeRelative) {
    if (!this.pendingMasks.length) return;
    const now = this.pendingMasks[0].animation.timeline?.currentTime;
    if (this.sweepStart !== null && typeof now === "number") timeRelative = now - this.sweepStart;
    // Register the next few words before they move so a delayed render frame
    // doesn't shift the original sweep or keep an entire phrase animating.
    while (this.pendingMasks[0]?.start <= timeRelative + WORD_EFFECT_LOOKAHEAD_MS) {
      const bounds = this.pendingMasks.shift();
      const animation = bounds.animation;
      if (timeRelative >= bounds.end) {
        this.settleMask(animation, bounds);
      } else {
        animation.currentTime = timeRelative;
        animation.play();
        if (this.sweepStart !== null) animation.startTime = this.sweepStart;
      }
    }
  }
  pause() {
    for (const a of this.animations) if (a.playState !== "idle" || !this.maskBounds.has(a)) a.pause();
  }
  resume(timeRelative) {
    if (auroraAmllNativeAnimate && Number.isFinite(timeRelative)) {
      this.setCurrentTime(timeRelative, true);
      return;
    }
    for (const a of this.animations) {
      if (this.maskBounds.get(a)?.settled) continue;
      const endTime = this.getAnimationEndTime(a);
      const currentTime = Number(a.currentTime ?? 0);
      if (a.playState !== "finished" && currentTime < endTime) a.play();
    }
  }
  settleMask(animation, bounds) {
    if (bounds.settled) return;
    bounds.element.style.maskPosition = bounds.last;
    bounds.settled = true;
    animation.cancel();
  }
  buildAnimations() {
    for (const [i, word] of this.words.entries()) {
      const wordEl = word.mainElement;
      if (!wordEl) continue;
      const fadeWidth = word.height * this.context.wordFadeWidth;
      this.updateWordMaskStyles(wordEl, word, fadeWidth);
      const frames = this.generateWordKeyframes(word, i, fadeWidth);
      // Keep AMLL's exact sweep and line-relative clock. Before the sweep
      // reaches this word there is only a static mask to paint.
      let first = 0;
      let last = frames.length - 1;
      while (first < last && frames[first].maskPosition === frames[first + 1].maskPosition) first++;
      while (last > first && frames[last].maskPosition === frames[last - 1].maskPosition) last--;
      wordEl.style.maskPosition = frames[0].maskPosition;
      if (first === last) continue;
      const start = frames[first].offset;
      const interval = frames[last].offset - start;
      const duration = Math.max(this.totalFadeDuration, 1);
      const delay = interval > 0 ? duration * start : 0;
      const activeDuration = interval > 0 ? duration * interval : duration;
      const keyframes = interval > 0 ? frames.slice(first, last + 1).map((frame) => ({
        maskPosition: frame.maskPosition,
        offset: (frame.offset - start) / interval
      })) : frames;
      try {
        const ani = auroraAmllAnimate(wordEl, keyframes, {
          delay,
          duration: activeDuration,
          id: `fade-word-${word.word}-${i}`,
          fill: "forwards"
        });
        if (auroraAmllNativeAnimate) {
          const bounds = {
            animation: ani, element: wordEl, first: frames[0].maskPosition, last: frames[last].maskPosition,
            start: delay, end: delay + activeDuration, settled: false
          };
          this.maskBounds.set(ani, bounds);
          // Keep the last pixel position without retaining a native fill effect.
          ani.onfinish = () => {
            if (ani.playState === "finished") this.settleMask(ani, bounds);
          };
          ani.cancel();
        } else ani.pause();
        this.animations.push(ani);
      } catch (err) {
        console.warn("\u5E94\u7528\u6E10\u53D8\u52A8\u753B\u53D1\u751F\u9519\u8BEF", frames, this.totalFadeDuration, err);
      }
    }
  }
  /**
  * 为单个单词 DOM 元素配置 CSS 渐变遮罩样式
  */
  updateWordMaskStyles(wordEl, word, fadeWidth) {
    const [maskImage, totalAspect] = generateFadeGradient(fadeWidth / (word.width + word.padding * 2));
    Object.assign(wordEl.style, {
      maskImage,
      maskRepeat: "no-repeat",
      maskSize: `${totalAspect * 100}% 100%`
    });
  }
  /**
  * 推导时间轴并生成单个单词在播放周期内的所有遮罩关键帧
  */
  generateWordKeyframes(targetWord, targetIndex, fadeWidth) {
    const widthBeforeSelf = this.words.slice(0, targetIndex).reduce((a, b) => a + b.width, 0) + (this.words[0] ? fadeWidth : 0);
    const minOffset = -(targetWord.width + targetWord.padding * 2 + fadeWidth);
    const initialPos = -widthBeforeSelf - targetWord.width - targetWord.padding - fadeWidth;
    const config = {
      minOffset,
      fadeWidth
    };
    const cursor = {
      curPos: initialPos,
      lastPos: initialPos,
      timeOffset: 0,
      lastTime: 0,
      lastTimeStamp: 0,
      frames: []
    };
    this.pushClampedKeyframe(cursor, config.minOffset);
    for (const [j, otherWord] of this.words.entries()) {
      this.advancePauseTimeline(cursor, otherWord.startTime, config);
      const rubySegments = otherWord.ruby?.filter((r) => Boolean(r?.word?.trim())) ?? [];
      if (rubySegments.length > 0) this.advanceRubyWordTimeline(cursor, otherWord, rubySegments, config, j);
      else this.advancePlainWordTimeline(cursor, otherWord, config, j);
    }
    return cursor.frames;
  }
  advancePauseTimeline(cursor, targetStartTime, config) {
    const curTimeStamp = targetStartTime - this.context.lineStartTime;
    const staticDuration = curTimeStamp - cursor.lastTimeStamp;
    if (staticDuration > 0) this.advanceTimelineStep(cursor, config, staticDuration, 0);
    cursor.lastTimeStamp = curTimeStamp;
  }
  /**
  * 推导带有 Ruby 注音的多音节单词时间线
  *
  * 原理是把每个主音节的总宽度均分给 ruby 片段总数，并应用每个 ruby 片段的时间给主音节
  *
  * 此功能具有诸多缺陷，如下所示：
  * 1. 汉字是一个紧凑的表意单位，内部由形旁、声旁或笔画构成，与读音之间不存在从左到右的序列关系，
  *    像是一个多音节英语单词按连字符分开时间轴和停顿这才有语义
  * 2. 在主音节中间分时间和停顿会导致用户必须将视线焦点从主音节上移到上方的 ruby
  *    注音，以寻找音节锚点，显然破坏用户预期
  * 3. ruby 的注音功能已由逐字音译承担
  *
  * 但考虑到功能已进入生产环境，因此保留此功能
  */
  advanceRubyWordTimeline(cursor, otherWord, rubySegments, config, wordIndex) {
    const rubyCharCount = rubySegments.reduce((sum, r) => sum + r.word.length, 0);
    const widthPerChar = otherWord.width / rubyCharCount;
    let charIndex = 0;
    for (const ruby of rubySegments) {
      const rubyStart = Math.max(ruby.startTime, otherWord.startTime);
      const rubyEnd = Math.min(Math.max(ruby.endTime, rubyStart), otherWord.endTime);
      const rubyStartStamp = rubyStart - this.context.lineStartTime;
      const rubyStaticDuration = rubyStartStamp - cursor.lastTimeStamp;
      if (rubyStaticDuration > 0) this.advanceTimelineStep(cursor, config, rubyStaticDuration, 0);
      cursor.lastTimeStamp = rubyStartStamp;
      const perCharDuration = Math.max(0, rubyEnd - rubyStart) / ruby.word.length;
      for (let i = 0; i < ruby.word.length; i++) {
        let movePx = widthPerChar;
        if (wordIndex === 0 && charIndex === 0) movePx += config.fadeWidth * 1.5;
        if (wordIndex === this.words.length - 1 && charIndex === rubyCharCount - 1) movePx += config.fadeWidth * 0.5;
        this.advanceTimelineStep(cursor, config, perCharDuration, movePx);
        cursor.lastTimeStamp += perCharDuration;
        charIndex++;
      }
    }
    const wordEndStamp = Math.max(otherWord.endTime - this.context.lineStartTime, cursor.lastTimeStamp);
    const wordTailDuration = wordEndStamp - cursor.lastTimeStamp;
    if (wordTailDuration > 0) this.advanceTimelineStep(cursor, config, wordTailDuration, 0);
    cursor.lastTimeStamp = wordEndStamp;
  }
  advancePlainWordTimeline(cursor, otherWord, config, wordIndex) {
    const { startTime, endTime, width } = otherWord;
    const fadeDuration = Math.max(0, endTime - startTime);
    let movePx = width;
    if (wordIndex === 0) movePx += config.fadeWidth * 1.5;
    if (wordIndex === this.words.length - 1) movePx += config.fadeWidth * 0.5;
    this.advanceTimelineStep(cursor, config, fadeDuration, movePx);
    cursor.lastTimeStamp += fadeDuration;
  }
  advanceTimelineStep(cursor, config, duration, movePx) {
    cursor.timeOffset += duration / this.totalFadeDuration;
    cursor.curPos += movePx;
    if (duration > 0) this.pushClampedKeyframe(cursor, config.minOffset);
  }
  pushClampedKeyframe(cursor, minOffset) {
    const moveOffset = cursor.curPos - cursor.lastPos;
    const time = Math.min(1, Math.max(0, cursor.timeOffset));
    const duration = time - cursor.lastTime;
    const msPerPixel = moveOffset !== 0 ? Math.abs(duration / moveOffset) : 0;
    if (cursor.curPos > minOffset && cursor.lastPos < minOffset) {
      const staticTime = Math.abs(cursor.lastPos - minOffset) * msPerPixel;
      cursor.frames.push({
        offset: cursor.lastTime + staticTime,
        maskPosition: `${Math.min(Math.max(cursor.lastPos, minOffset), 0)}px 0`
      });
    }
    if (cursor.curPos > 0 && cursor.lastPos < 0) {
      const staticTime = Math.abs(cursor.lastPos) * msPerPixel;
      cursor.frames.push({
        offset: cursor.lastTime + staticTime,
        maskPosition: `${Math.min(Math.max(cursor.curPos, minOffset), 0)}px 0`
      });
    }
    cursor.frames.push({
      offset: time,
      maskPosition: `${Math.min(Math.max(cursor.curPos, minOffset), 0)}px 0`
    });
    cursor.lastPos = cursor.curPos;
    cursor.lastTime = time;
  }
  getAnimationEndTime(animation) {
    const timing = auroraAmllAnimationTiming(animation);
    return Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0);
  }
  dispose() {
    for (const a of this.animations) a.cancel();
    this.animations.length = 0;
    this.pendingMasks.length = 0;
    for (const word of this.words) {
      const wordEl = word.mainElement;
      if (wordEl) wordEl.style.removeProperty("mask");
    }
  }
};
function createLineMaskAnimator(words, context) {
  if (context.supportMaskImage) return new WebMaskAnimator(words, context);
  else return new CalcMaskAnimator(words, context);
}
var BRIGHTNESS_SETTLE_MS = 500;
var LineBrightness = class LineBrightness2 {
  main;
  enabled;
  dim;
  /**
  * 副本定位所需的几何参数缓存。
  *
  * 在歌词行构建流程中，于样式解析完成的当帧提前写入缓存，避免克隆副本时重复调用
  * `getComputedStyle` 触发强制同步布局。
  *
  * 当发生尺寸变更时，尺寸监听回调会触发遮罩重建流程，该几何缓存亦随之同步更新。
  */
  geometry;
  /** requestAnimationFrame 回调句柄，用于延迟解除过渡压制 */
  transitionRestore;
  /** 当前行是否处于亮度层活跃窗口内，由排版逻辑在状态变更时下发 */
  inWindow = true;
  /** 该行退出高亮状态的时刻，用于确保副本保留足够的时长以完成淡出过渡 */
  highlightExitedAt = 0;
  /** 正在运行的淡入激活补间动画句柄 */
  dimAnimation;
  mainAnimation;
  /** 该实例是否已彻底销毁 */
  isDisposed = false;
  constructor(main, enabled = true) {
    this.main = main;
    this.enabled = enabled;
  }
  /**
  * 当前实例是否已被彻底销毁
  */
  get disposed() {
    return this.isDisposed;
  }
  /**
  * 当前行是否已成功构建并持有副本
  */
  get isReady() {
    return !this.isDisposed && this.dim !== void 0;
  }
  /**
  * 设置当前行是否处于亮度活跃窗口内。
  *
  * 若当前已脱离活跃窗口，且退出高亮的淡出过渡已完成，则会立即回收副本以节省资源。
  * @param inWindow 是否处于活跃窗口内
  */
  setInWindow(inWindow) {
    if (this.isDisposed) return;
    if (this.inWindow === inWindow) {
      if (!inWindow) this.sync();
      return;
    }
    this.inWindow = inWindow;
    this.sync();
  }
  /**
  * 记录当前行退出高亮状态的时刻。
  *
  * 当歌词行从渐变高亮（GRADIENT）退出时调用，确保退出后的淡出过渡能够完整播放。
  */
  markHighlightExited() {
    if (this.isDisposed) return;
    this.cancelActivationAnimation();
    this.highlightExitedAt = performance.now();
  }
  /**
  * 在冷启动进入高亮态时播放淡入补间动画。
  *
  * 当歌词行先前脱离活跃窗口（未预先构建副本）而直接被激活（例如跨区间跳转或点击）时，
  * 由于 DOM 刚插入时已处于高亮父级下，无法自然触发 CSS opacity 过渡，
  * 故通过 Web Animations API 显式补齐 300ms 的交叉淡入补间。
  */
  playActivationTransition() {
    if (this.isDisposed || !this.dim) return;
    this.cancelActivationAnimation();
    const dimAnim = auroraAmllAnimate(this.dim, [{ opacity: 0.2 }, { opacity: 0 }], {
      duration: 300,
      easing: "ease-out"
    });
    this.dimAnimation = dimAnim;
    dimAnim.onfinish = () => {
      if (this.dimAnimation === dimAnim) this.dimAnimation = void 0;
    };
    const mainAnim = auroraAmllAnimate(this.main, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 300,
      easing: "ease-out"
    });
    this.mainAnimation = mainAnim;
    mainAnim.onfinish = () => {
      if (this.mainAnimation === mainAnim) this.mainAnimation = void 0;
    };
  }
  /**
  * 取消当前正在执行的冷启动淡入动画
  */
  cancelActivationAnimation() {
    if (this.dimAnimation) {
      this.dimAnimation.cancel();
      this.dimAnimation = void 0;
    }
    if (this.mainAnimation) {
      this.mainAnimation.cancel();
      this.mainAnimation = void 0;
    }
  }
  /**
  * 根据活跃窗口与挂载状态同步副本的生命周期。
  *
  * 位于活跃窗口内时按需构建副本。
  * 若显式指定强制重建，或副本尚未创建，均会基于主层当前最新的 DOM 结构重新克隆构建。
  * 移出活跃窗口后，需等待退出淡出过渡动画完整播放完毕（达到 `BRIGHTNESS_SETTLE_MS`）方可回收。
  * @param forceRebuild 是否强制重新克隆构建副本，用于换行结构或尺寸变更后的 DOM 同步
  */
  sync(forceRebuild = false) {
    if (this.isDisposed) return;
    if (!this.enabled) {
      if (this.isReady) this.deactivate();
      return;
    }
    if (this.inWindow) {
      if ((!this.isReady || forceRebuild) && this.main.isConnected) this.rebuild();
      return;
    }
    if (this.isReady && performance.now() - this.highlightExitedAt >= BRIGHTNESS_SETTLE_MS) this.deactivate();
  }
  /**
  * 在样式刷新完成时捕获副本定位的几何参数，并同步更新至已挂载的副本元素。
  *
  * 容器尺寸变化会同时影响字号与行宽，而对唱行的内边距为行宽的百分比，二者均会导致原件布局盒位移。
  * 由于副本仅在重新构建时才会读取初始几何，此处必须将最新的几何属性显式写回已挂载的副本样式，
  * 避免已有副本滞留在过期的旧坐标。
  * @param mainStyle 调用方预先计算的的原件计算样式。未提供时会自行读取
  */
  captureGeometry(mainStyle) {
    if (this.isDisposed) return;
    this.geometry = this.measureGeometry(mainStyle);
    if (this.dim && this.geometry) Object.assign(this.dim.style, this.geometry);
  }
  /**
  * 重建副本以使其与当前行的内容和尺寸保持严格同步。
  */
  rebuild() {
    if (!this.enabled || this.isDisposed) return;
    const parent = this.main.parentElement;
    const geometry = this.geometry ?? this.measureGeometry();
    if (!parent || !geometry) return;
    this.clearCopy();
    const dim = this.main.cloneNode(true);
    if (!(dim instanceof HTMLElement)) return;
    dim.classList.remove(lyric_player_module_default.lyricMainLineBright);
    dim.classList.add(lyric_player_module_default.lyricMainLineDim);
    dim.setAttribute("aria-hidden", "true");
    dim.inert = true;
    dim.style.removeProperty("transition");
    Object.assign(dim.style, geometry);
    dim.style.removeProperty("mask");
    dim.style.removeProperty("-webkit-mask");
    for (const element of dim.querySelectorAll("*")) {
      if (!(element instanceof HTMLElement)) continue;
      element.style.removeProperty("mask");
      element.style.removeProperty("-webkit-mask");
    }
    parent.append(dim);
    this.setMainBright(true);
    this.dim = dim;
  }
  /**
  * 临时停用亮度层并回收副本（用于离开活跃窗口、移出渲染视口或淡出结束）。
  *
  * 区别于终态销毁 {@link dispose}，停用操作保留后续重新激活的可能性，并通过 CSS 过渡抑制与
  * 下一帧恢复机制保证主行与副本之间的平滑解离，防止移出窗口时因图层剥离导致视觉闪烁。
  */
  deactivate() {
    if (this.isDisposed) return;
    this.clearCopy();
    this.setMainBright(false);
  }
  /**
  * 彻底销毁并释放亮层相关资源。
  *
  * 终结该实例的生命周期，同步清理所有已挂载的副本元素、镜像动画、过渡抑制以及挂起的 rAF 句柄。
  * 与 {@link deactivate} 不同，终态销毁为同步确定性操作，绝不派发新的异步帧任务。
  */
  dispose() {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.releaseTransitionSuppression();
    this.clearCopy();
    this.main.classList.remove(lyric_player_module_default.lyricMainLineBright);
    this.main.style.transition = "";
  }
  /**
  * 测量原件 Border Box 相对于父级内 Padding Box 的定位偏移量。
  *
  * 水平方向通过左右双向约束（`left` + `right`）替代显式设置 `width`。
  * 由于计算样式中的宽度受元素自身 `box-sizing` 属性影响，若宿主页面存在全局的 `border-box` 重置，
  * 读取出的宽度即为边框盒宽度。此时若副本再次叠加自身内边距，会导致副本宽度超出原件并向两侧异常溢出。
  *
  * 原件属于自适应宽度的块级盒，其边框盒由父容器内容盒减去自身外边距求解得出。
  * 因此将相同的偏移量应用于副本时，解出的盒模型各边将与原件严格重合。
  * @param mainStyle 调用方预先计算的的原件计算样式。未提供时会自行读取
  * @returns 包含 top、left、right 像素字符串的几何对象。若样式尚未就绪则返回 `undefined`
  */
  measureGeometry(mainStyle) {
    const parent = this.main.parentElement;
    if (!parent) return void 0;
    const mainComputed = mainStyle ?? getComputedStyle(this.main);
    const parentStyle = getComputedStyle(parent);
    const edges = [
      parentStyle.paddingTop,
      parentStyle.paddingLeft,
      parentStyle.paddingRight,
      mainComputed.marginTop,
      mainComputed.marginLeft,
      mainComputed.marginRight
    ].map((value) => LineBrightness2.parsePx(value));
    if (edges.some((value) => value === void 0)) return;
    const [paddingTop, paddingLeft, paddingRight, marginTop, marginLeft, marginRight] = edges;
    return {
      top: `${paddingTop + marginTop}px`,
      left: `${paddingLeft + marginLeft}px`,
      right: `${paddingRight + marginRight}px`
    };
  }
  /**
  * 从 Computed Style 中读取以 px 为单位的数值
  */
  static parsePx(value) {
    return value.endsWith("px") ? Number.parseFloat(value) : void 0;
  }
  /**
  * 切换原件的亮层形态
  *
  * 亮度层与暗层的静息态视觉表现保持一致。窗口外由行级单层遮罩提供均匀静息外观，
  * 窗口内则由亮度层叠加副本呈现相同效果。因此形态切换本身不应触发视觉过渡动画，
  * 必须瞬时完成。
  *
  * 若允许 `opacity` 触发过渡动画，切换瞬间会出现图层叠加导致的闪烁瑕疵，即刚进入窗口的歌词行会因叠加而瞬间过亮后回暗，
  * 刚移出窗口的歌词行则会因图层剥离而瞬时消失再重新显现。
  *
  * 瞬时切换通过临时抑制 CSS 过渡实现：
  * 1. 先将原件样式的 `transition` 显式设为 `none`。
  * 2. 切换 CSS 类名，使 `opacity` 目标值发生变更时因缺失过渡定义而跳过过渡动画。
  *
  * 该抑制状态无法在当前帧内立即同步解除：
  * - 若在同一帧内恢复 `transition`，样式变更会被浏览器合并处理，依然会按恢复后的规则建立过渡动画。
  * - 若通过读取计算样式强制触发重排以使样式变更立即生效，会导致整页在构建帧中重复执行样式解析。
  *
  * 因此，过渡抑制的恢复推迟至下一帧（通过 `requestAnimationFrame`）执行。此时目标样式已在本帧常规渲染流程中
  * 完成提交，恢复 `transition` 属性不会变更任何已渲染的样式，从而避免触发非预期的过渡动画。
  * @param enabled 是否开启亮层形态
  */
  setMainBright(enabled) {
    if (this.isDisposed) return;
    if (this.main.classList.contains(lyric_player_module_default.lyricMainLineBright) === enabled) return;
    this.releaseTransitionSuppression();
    this.main.classList.toggle(lyric_player_module_default.lyricMainLineBright, enabled);
    if (!this.main.isConnected) return;
    this.main.style.transition = "none";
    this.transitionRestore = requestAnimationFrame(() => {
      this.transitionRestore = void 0;
      if (this.isDisposed || !this.main.isConnected) {
        this.main.style.transition = "";
        return;
      }
      this.releaseTransitionSuppression();
    });
  }
  /**
  * 解除对 CSS 过渡效果的临时抑制
  *
  * 两次状态切换之间可能交叠多个异步恢复回调，先触发的解除调用始终有效，重复调用幂等且安全
  */
  releaseTransitionSuppression() {
    if (this.transitionRestore !== void 0) {
      cancelAnimationFrame(this.transitionRestore);
      this.transitionRestore = void 0;
    }
    this.main.style.transition = "";
  }
  /**
  * 清理已创建的镜像动画与暗层副本元素
  */
  clearCopy() {
    this.cancelActivationAnimation();
    this.dim?.remove();
    this.dim = void 0;
  }
};
var LyricLineEl = class extends LyricLineBase {
  lyricPlayer;
  lyricLine;
  element = document.createElement("div");
  splittedWords = [];
  built = false;
  renderMode = LyricLineRenderMode.SOLID;
  maskAnimator;
  /**
  * 亮层与均匀副本
  *
  * 逐词遮罩的渐变停止点固定在 1 / 0.4，行的整体明暗由副本承担
  */
  brightness;
  /**
  * 上次构建遮罩时全部输入的签名
  *
  * 输入未变时跳过重建流程，避免首次显示后触发的尺寸回调导致刚生成的遮罩被冗余销毁与重复构建
  */
  maskSignature = "";
  /** 上次接收到的行尺寸，用于在尺寸未变化时跳过冗余的二次测量 */
  lastLineSize;
  lastScaleNum = -1;
  lineHasRubyWords;
  lineHasRomanWords;
  /**
  * 用于平衡换行、尽量减少各行长度差异的类
  */
  balancer;
  constructor(lyricPlayer, lyricLine = {
    words: [],
    translatedLyric: "",
    romanLyric: "",
    startTime: 0,
    endTime: 0,
    isBG: false,
    isDuet: false
  }) {
    super();
    this.lyricPlayer = lyricPlayer;
    this.lyricLine = lyricLine;
    this.lineHasRubyWords = this.lyricLine.words.some((word) => (word.ruby?.length ?? 0) > 0);
    this.lineHasRomanWords = this.lyricLine.words.some((word) => (word.romanWord?.trim().length ?? 0) > 0);
    this.element.setAttribute("class", lyric_player_module_default.lyricLine);
    this.element.dataset.amllRole = "line";
    if (this.lyricLine.isBG) this.element.classList.add(lyric_player_module_default.lyricBgLine);
    if (this.lyricLine.isDuet) this.element.classList.add(lyric_player_module_default.lyricDuetLine);
    this.element.appendChild(document.createElement("div"));
    this.element.appendChild(document.createElement("div"));
    this.element.appendChild(document.createElement("div"));
    const main = this.element.children[0];
    const trans = this.element.children[1];
    const roman = this.element.children[2];
    main.setAttribute("class", lyric_player_module_default.lyricMainLine);
    main.dataset.amllRole = "main";
    this.brightness = new LineBrightness(main, !this.lyricPlayer._getIsNonDynamic());
    trans.setAttribute("class", lyric_player_module_default.lyricSubLine);
    trans.dataset.amllRole = "translation";
    roman.setAttribute("class", lyric_player_module_default.lyricSubLine);
    roman.dataset.amllRole = "romanization";
    if (LyricLineBase.wordSegmenter) this.balancer = new LineBalancer(main);
    this.rebuildStyle();
  }
  isEnabled = false;
  pendingWordEffects = [];
  rewindingWordEffects = [];
  wordEffectsStart = null;
  syncWordEffects(relativeTime, shouldPlay) {
    this.pendingWordEffects.length = 0;
    this.rewindingWordEffects.length = 0;
    this.wordEffectsStart = null;
    for (const word of this.splittedWords) for (const animation of word.elementAnimations) {
      const timing = auroraAmllAnimationTiming(animation);
      const delay = Number(timing?.delay ?? 0);
      const end = delay + Number(timing?.duration ?? 0);
      const now = animation.timeline?.currentTime;
      if (this.wordEffectsStart === null && shouldPlay && auroraAmllNativeAnimate && typeof now === "number") {
        this.wordEffectsStart = now - relativeTime;
      }
      if (auroraAmllNativeAnimate && delay > relativeTime + (shouldPlay ? WORD_EFFECT_LOOKAHEAD_MS : 0)) {
        if (animation.playState !== "idle") animation.cancel();
        this.pendingWordEffects.push({ animation, delay, end });
        continue;
      }
      animation.currentTime = relativeTime;
      animation.playbackRate = 1;
      if (shouldPlay && relativeTime < end) {
        animation.play();
        if (this.wordEffectsStart !== null) animation.startTime = this.wordEffectsStart;
      } else animation.pause();
    }
    this.pendingWordEffects.sort((a, b) => a.delay - b.delay);
  }
  advanceWordEffects(relativeTime) {
    if (!this.pendingWordEffects.length) return;
    const now = this.pendingWordEffects[0].animation.timeline?.currentTime;
    if (this.wordEffectsStart !== null && typeof now === "number") relativeTime = now - this.wordEffectsStart;
    while (this.pendingWordEffects[0]?.delay <= relativeTime + WORD_EFFECT_LOOKAHEAD_MS) {
      const { animation, end } = this.pendingWordEffects.shift();
      animation.currentTime = Math.min(relativeTime, end);
      animation.playbackRate = 1;
      if (relativeTime < end) {
        animation.play();
        if (this.wordEffectsStart !== null) animation.startTime = this.wordEffectsStart;
      } else animation.pause();
    }
  }
  async enable(maskAnimationTime = this.lyricPlayer.getCurrentTime(), shouldPlay = this.lyricPlayer.getIsPlaying()) {
    this.isEnabled = true;
    this.element.classList.add(lyric_player_module_default.active);
    const main = this.element.children[0];
    const relativeTime = clampPositive(maskAnimationTime - this.lyricLine.startTime);
    this.syncWordEffects(relativeTime, shouldPlay);
    this.maskAnimator?.setCurrentTime(relativeTime, shouldPlay);
    main.classList.add(lyric_player_module_default.active);
  }
  disable() {
    this.isEnabled = false;
    this.pendingWordEffects.length = 0;
    this.rewindingWordEffects.length = 0;
    this.element.classList.remove(lyric_player_module_default.active);
    this.setRenderMode(LyricLineRenderMode.SOLID);
    const main = this.element.children[0];
    for (const word of this.splittedWords) for (const a of word.elementAnimations) if (a.id === "float-word" || a.id.includes("emphasize-word-float-only")) {
      if (auroraAmllNativeAnimate) {
        const delay = Number(auroraAmllAnimationTiming(a)?.delay ?? 0);
        if (a.playState === "idle") continue;
        if (Number(a.currentTime ?? 0) <= delay) {
          a.cancel();
          continue;
        }
        this.rewindingWordEffects.push({ animation: a, delay });
      }
      a.playbackRate = -1;
      a.play();
    }
    this.maskAnimator?.pause();
    main.classList.remove(lyric_player_module_default.active);
  }
  lastWord;
  async resume() {
    if (!this.isEnabled) return;
    const relativeTime = clampPositive(this.lyricPlayer.getCurrentTime() - this.lyricLine.startTime);
    if (auroraAmllNativeAnimate) this.syncWordEffects(relativeTime, true);
    else for (const word of this.splittedWords) for (const a of word.elementAnimations) if (!this.lastWord || this.splittedWords.indexOf(this.lastWord) < this.splittedWords.indexOf(word)) {
      const timing = auroraAmllAnimationTiming(a);
      const endTime = Number(timing?.delay ?? 0) + Number(timing?.duration ?? 0);
      if (a.playState !== "finished" && (a.currentTime || 0) < endTime) a.play();
    }
    this.maskAnimator?.resume(relativeTime);
  }
  async pause() {
    if (!this.isEnabled) return;
    for (const word of this.splittedWords) for (const a of word.elementAnimations) {
      if (!auroraAmllNativeAnimate || a.playState !== "idle") a.pause();
    }
    this.maskAnimator?.pause();
  }
  getLine() {
    return this.lyricLine;
  }
  show() {
    if (!this.built) {
      this.rebuildElement();
      this.built = true;
    } else if (!this.maskAnimator) this.updateMaskImageSync();
    this.brightness.sync();
  }
  /** 离开渲染范围时释放副本，避免不可见元素继续持有镜像动画 */
  hide() {
    this.brightness.deactivate();
  }
  rebuildStyle() {
    const style = this.element.style;
    const currentScale = this.lineTransforms.scale.getCurrentPosition() / 100;
    if (Math.abs(currentScale - this.lastScaleNum) >= 1e-4) {
      this.lastScaleNum = currentScale;
      style.transform = `scale(${currentScale.toFixed(3)})`;
    }
  }
  rebuildElement() {
    this.disposeElements();
    const main = this.element.children[0];
    const trans = this.element.children[1];
    const roman = this.element.children[2];
    if (this.lyricPlayer._getIsNonDynamic()) {
      main.textContent = this.lyricLine.words.map((w) => w.word).join("");
      this.setSubLinesText(trans, roman);
      this.syncMaskAfterRebuild();
      return;
    }
    const chunkedWords = chunkAndSplitLyricWords(this.lyricLine.words);
    main.replaceChildren();
    for (const chunk of chunkedWords) this.buildWord(chunk, main);
    this.setSubLinesText(trans, roman);
    this.syncMaskAfterRebuild();
  }
  /**
  * 元素重建后重新同步遮罩
  *
  * 重建操作会释放原有遮罩。若此时元素已挂载则立刻重新构建，未挂载的行则留待
  * {@link show} 进入渲染范围时处理，避免对不可见元素执行无效测量。
  */
  syncMaskAfterRebuild() {
    if (this.element.isConnected) this.updateMaskImageSync();
  }
  /** 设置翻译与音译行文本 */
  setSubLinesText(trans, roman) {
    trans.textContent = this.lyricLine.translatedLyric;
    roman.textContent = this.lyricLine.romanLyric;
  }
  getRubyCharCount(word) {
    return (word.ruby ?? []).reduce((total, ruby) => total + ruby.word.length, 0);
  }
  getRubySegments(word) {
    return (word.ruby ?? []).filter((ruby) => (ruby?.word?.trim().length ?? 0) > 0);
  }
  createWord(word, shouldEmphasize, floatWord = word) {
    const mainWordEl = document.createElement("span");
    const subElements = [];
    const romanWord = word.romanWord?.trim() ?? "";
    const wordContainer = this.lineHasRubyWords ? document.createElement("span") : mainWordEl;
    const wordTextContainer = this.lineHasRubyWords ? document.createElement("span") : wordContainer;
    if (this.lineHasRubyWords) {
      const rubyWordEl = document.createElement("span");
      const rubySegments = this.getRubySegments(word);
      for (const ruby of rubySegments) {
        const rubyPartEl = document.createElement("span");
        rubyPartEl.textContent = ruby.word;
        rubyPartEl.dataset.startTime = String(ruby.startTime);
        rubyPartEl.dataset.endTime = String(ruby.endTime);
        rubyWordEl.appendChild(rubyPartEl);
      }
      rubyWordEl.classList.add(lyric_player_module_default.rubyWord);
      mainWordEl.classList.add(lyric_player_module_default.wordWithRuby);
      wordContainer.classList.add(lyric_player_module_default.wordBody);
      wordTextContainer.classList.add(lyric_player_module_default.rubyBaseWord);
      wordContainer.appendChild(wordTextContainer);
      mainWordEl.appendChild(rubyWordEl);
      mainWordEl.appendChild(wordContainer);
    }
    const displayWord = word.word;
    if (shouldEmphasize) {
      mainWordEl.classList.add(lyric_player_module_default.emphasize);
      const trimmedWord = displayWord.trim();
      if (LyricLineBase.graphemeSegmenter) for (const { segment } of LyricLineBase.graphemeSegmenter.segment(trimmedWord)) {
        const charEl = document.createElement("span");
        charEl.textContent = segment;
        subElements.push(charEl);
        wordTextContainer.appendChild(charEl);
      }
      else for (const segment of Array.from(trimmedWord)) {
        const charEl = document.createElement("span");
        charEl.textContent = segment;
        subElements.push(charEl);
        wordTextContainer.appendChild(charEl);
      }
    } else if (this.lineHasRomanWords) {
      const wordEl = document.createElement("span");
      wordEl.textContent = displayWord.trim();
      wordTextContainer.appendChild(wordEl);
    } else if (romanWord.length === 0) wordTextContainer.textContent = displayWord.trim();
    if (this.lineHasRomanWords) {
      const romanWordEl = document.createElement("span");
      romanWordEl.textContent = romanWord.length > 0 ? romanWord : "\xA0";
      romanWordEl.classList.add(lyric_player_module_default.romanWord);
      wordContainer.appendChild(romanWordEl);
    }
    return {
      ...word,
      mainElement: mainWordEl,
      subElements,
      elementAnimations: shouldEmphasize ? [] : [createFloatAnimation(mainWordEl, {
        word: floatWord,
        lineStartTime: this.lyricLine.startTime,
        isBG: this.lyricLine.isBG
      })],
      width: 0,
      height: 0,
      padding: 0,
      shouldEmphasize
    };
  }
  buildWord(input, main) {
    const chunk = Array.isArray(input) ? input : [input];
    if (chunk.length === 0) return;
    if (chunk.every((w) => !w.word.trim())) {
      const textContent = chunk.map((w) => w.word).join("");
      main.appendChild(document.createTextNode(textContent));
      return;
    }
    const merged = chunk.reduce((a, b) => {
      a.endTime = Math.max(a.endTime, b.endTime);
      a.startTime = Math.min(a.startTime, b.startTime);
      a.word += b.word;
      return a;
    }, {
      word: "",
      romanWord: "",
      startTime: Number.POSITIVE_INFINITY,
      endTime: Number.NEGATIVE_INFINITY,
      wordType: "normal",
      obscene: false
    });
    const emp = isCJK(merged.word) ? chunk.some((word) => LyricLineBase.shouldEmphasize(word)) : LyricLineBase.shouldEmphasize(merged);
    const wrapperWordEl = document.createElement("span");
    wrapperWordEl.classList.add(lyric_player_module_default.emphasizeWrapper);
    const characterElements = [];
    for (const word of chunk) {
      if (!word.word.trim()) {
        wrapperWordEl.appendChild(document.createTextNode(word.word));
        continue;
      }
      const realWord = this.createWord(word, emp, emp ? merged : word);
      if (emp) characterElements.push(...realWord.subElements);
      this.splittedWords.push(realWord);
      wrapperWordEl.appendChild(realWord.mainElement);
    }
    if (emp && this.splittedWords.length > 0) {
      const lastWordOfChunk = this.splittedWords[this.splittedWords.length - 1];
      const rubyCharCount = chunk.reduce((total, word) => total + this.getRubyCharCount(word), 0);
      const lineWords = this.lyricLine.words;
      const isLastWord = lineWords.length > 0 && merged.word.includes(lineWords[lineWords.length - 1].word);
      lastWordOfChunk.elementAnimations.push(...createEmphasizeAnimation({
        word: merged,
        characterElements,
        duration: merged.endTime - merged.startTime,
        delay: merged.startTime - this.lyricLine.startTime,
        rubyCharCount,
        isBG: this.lyricLine.isBG,
        isLastWord
      }));
    }
    main.appendChild(wrapperWordEl);
  }
  onLineSizeChange(size) {
    if (this.maskAnimator && this.lastLineSize && this.lastLineSize[0] === size[0] && this.lastLineSize[1] === size[1]) return;
    const isInitialObservation = !this.lastLineSize && Boolean(this.maskAnimator);
    this.lastLineSize = [size[0], size[1]];
    if (isInitialObservation) return;
    this.updateMaskImageSync();
  }
  measureWords() {
    const words = this.splittedWords;
    if (words.length === 0) return;
    const firstEl = words[0].mainElement;
    const padding = firstEl ? Number.parseFloat(getComputedStyle(firstEl).paddingLeft) : 0;
    for (const word of words) {
      const el = word.mainElement;
      if (el) {
        word.padding = padding;
        word.width = el.clientWidth - padding * 2;
        word.height = el.clientHeight - padding * 2;
      } else {
        word.width = 0;
        word.height = 0;
        word.padding = 0;
      }
    }
  }
  /**
  * 计算本次遮罩构建全部输入的特征签名
  * @param containerWidth 换行平衡所使用的容器可用宽度
  * @param maxEndTime 遮罩动画时间轴的结束时间
  */
  computeMaskSignature(containerWidth, maxEndTime) {
    let signature = `${this.splittedWords.length}|${this.lyricLine.startTime}|${maxEndTime}|${containerWidth}|${this.lyricPlayer.getWordFadeWidth()}|${this.lyricPlayer.supportMaskImage ? 1 : 0}|${this.lyricPlayer._getIsNonDynamic() ? 1 : 0}`;
    for (const word of this.splittedWords) signature += `|${word.width},${word.height},${word.padding}`;
    return signature;
  }
  /**
  * 同步遮罩状态，使其与当前歌词内容、尺寸及时间轴保持一致
  * @returns 本次调用是否实际触发了遮罩重建
  */
  updateMaskImageSync() {
    if (!this.element.isConnected) {
      this.invalidateMask();
      return false;
    }
    const mainStyle = getComputedStyle(this.element.children[0]);
    this.measureWords();
    this.brightness.captureGeometry(mainStyle);
    const maxEndTime = Math.max(0, ...this.splittedWords.map((w) => w.endTime), this.lyricLine.endTime);
    const containerWidth = this.balancer?.getContainerWidth(mainStyle) ?? 0;
    const signature = this.computeMaskSignature(containerWidth, maxEndTime);
    if (this.maskAnimator && signature === this.maskSignature) return false;
    this.maskSignature = signature;
    if (this.balancer && LyricLineBase.wordSegmenter) this.balancer.balanceLineBreaks(this.lyricPlayer._getIsNonDynamic(), this.splittedWords.length > 0, LyricLineBase.wordSegmenter, mainStyle);
    this.maskAnimator?.dispose();
    this.maskAnimator = createLineMaskAnimator(this.splittedWords, {
      lineStartTime: this.lyricLine.startTime,
      lineEndTime: maxEndTime,
      wordFadeWidth: this.lyricPlayer.getWordFadeWidth(),
      supportMaskImage: this.lyricPlayer.supportMaskImage
    });
    this.maskAnimator.apply();
    this.brightness.sync(true);
    if (this.isEnabled) {
      const isPlayerRunning = this.lyricPlayer.getIsPlaying?.() ?? true;
      this.enable(this.lyricPlayer.getCurrentTime(), isPlayerRunning);
    }
    return true;
  }
  getElement() {
    return this.element;
  }
  setRenderMode(mode) {
    if (this.renderMode === mode) return;
    if (this.renderMode === LyricLineRenderMode.GRADIENT) this.brightness.markHighlightExited();
    this.renderMode = mode;
    this.element.classList.toggle(lyric_player_module_default.gradientMask, mode === LyricLineRenderMode.GRADIENT);
  }
  setTransform(scale = this.scale, opacity = this.opacity, blur = 0, delay = Duration.ZERO, mode = LyricLineRenderMode.SOLID, inBrightnessWindow = true) {
    super.setTransform(scale, opacity, blur, delay);
    const isColdActivation = this.renderMode !== LyricLineRenderMode.GRADIENT && mode === LyricLineRenderMode.GRADIENT && !this.brightness.isReady;
    this.setRenderMode(mode);
    this.top = 0;
    this.scale = scale;
    this.delay = delay;
    this.brightness.setInWindow(inBrightnessWindow);
    if (isColdActivation) this.brightness.playActivationTransition();
    if (this.lyricPlayer.getEnableSpring()) this.lineTransforms.scale.setTargetPosition(scale);
    else this.lineTransforms.scale.setPosition(scale);
  }
  update(delta = Duration.ZERO) {
    if (this.isEnabled && this.lyricPlayer.getIsPlaying()) {
      const relativeTime = clampPositive(this.lyricPlayer.getCurrentTime() - this.lyricLine.startTime);
      this.maskAnimator?.advance?.(relativeTime);
      this.advanceWordEffects(relativeTime);
    }
    for (let i = this.rewindingWordEffects.length - 1; i >= 0; i--) {
      const { animation, delay } = this.rewindingWordEffects[i];
      if (Number(animation.currentTime ?? 0) <= delay) {
        animation.cancel();
        this.rewindingWordEffects.splice(i, 1);
      }
    }
    if (!this.lyricPlayer.getEnableSpring()) return;
    const scaleMoving = !this.lineTransforms.scale.arrived();
    this.lineTransforms.scale.update(delta);
    if (scaleMoving) this.isUiDirty = true;
  }
  commitChanges() {
    if (this.isUiDirty) {
      this.rebuildStyle();
      this.isUiDirty = false;
    }
  }
  /** @internal */
  _getDebugTargetPos() {
    return `[\u4F4D\u79FB: ${this.top}; \u7F29\u653E: ${this.scale}; \u5EF6\u65F6: ${this.delay}]`;
  }
  /**
  * 将当前遮罩标记为失效，使其在下次进入渲染范围时由 {@link show} 重建
  *
  * 用于影响遮罩几何的配置在行未挂载时发生变更的场景，
  * 此时无法立刻测量出有效几何信息，只能待元素重新回到文档后重建。
  */
  invalidateMask() {
    this.maskAnimator?.dispose();
    this.maskAnimator = void 0;
    this.maskSignature = "";
    this.lastLineSize = void 0;
  }
  disposeElements() {
    this.pendingWordEffects.length = 0;
    this.rewindingWordEffects.length = 0;
    this.brightness.deactivate();
    this.balancer?.reset();
    this.invalidateMask();
    for (const realWord of this.splittedWords) {
      for (const a of realWord.elementAnimations) a.cancel();
      for (const sub of realWord.subElements) {
        sub.remove();
        sub.parentNode?.removeChild(sub);
      }
      realWord.elementAnimations = [];
      realWord.subElements = [];
      if (realWord.mainElement?.parentNode) realWord.mainElement.parentNode.removeChild(realWord.mainElement);
    }
    this.splittedWords = [];
    const main = this.element.children[0];
    const trans = this.element.children[1];
    const roman = this.element.children[2];
    if (main) main.replaceChildren();
    if (trans) trans.replaceChildren();
    if (roman) roman.replaceChildren();
  }
  dispose() {
    this.brightness.dispose();
    this.disposeElements();
    this.element.remove();
  }
};
var LyricLineMouseEvent = class extends MouseEvent {
  lineIndex;
  line;
  bgLine;
  /**
  * 自定义标志位，用于记录外部是否调用了 `stopPropagation`
  */
  isPropagationStopped = false;
  constructor(lineIndex, line, bgLine, event) {
    super(`line-${event.type}`, event);
    this.lineIndex = lineIndex;
    this.line = line;
    this.bgLine = bgLine;
  }
  stopPropagation() {
    this.isPropagationStopped = true;
    super.stopPropagation();
  }
  stopImmediatePropagation() {
    this.isPropagationStopped = true;
    super.stopImmediatePropagation();
  }
};
var DomLyricPlayer = class extends LyricPlayerBase {
  abortController = new AbortController();
  currentLyricGroups = [];
  nativeLineMotion = false;
  setNativeLineMotion(enable) {
    const next = enable && typeof auroraAmllNativeAnimate === "function";
    if (next === this.nativeLineMotion) return;
    this.nativeLineMotion = next;
    for (const group of this.currentLyricGroups) group.isUiDirty = true;
  }
  onResize() {
    const computedStyles = getComputedStyle(this.element);
    this._baseFontSize = Number.parseFloat(computedStyles.fontSize);
    this.rebuildStyle();
  }
  supportPlusLighter = CSS.supports("mix-blend-mode", "plus-lighter");
  supportMaskImage = CSS.supports("mask-image", "none");
  innerSize = [0, 0];
  onMouseEventHandler = (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const groupEl = target.closest(`.${lyric_player_module_default.lyricLineWrapper}`);
    if (!groupEl) return;
    const group = this.lyricGroupElementMap.get(groupEl);
    if (!group) return;
    const mainLine = group.mainLine;
    const bgLine = group.bgLine;
    const evt = new LyricLineMouseEvent(this.lyricLinesIndexes.get(mainLine) ?? -1, mainLine, bgLine, e);
    if (!this.dispatchEvent(evt) || evt.defaultPrevented) e.preventDefault();
    if (evt.isPropagationStopped) {
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
  };
  /**
  * 是否为非逐词歌词
  * @internal
  */
  _getIsNonDynamic() {
    return this.isNonDynamic;
  }
  _baseFontSize = Number.parseFloat(getComputedStyle(this.element).fontSize);
  get baseFontSize() {
    return this._baseFontSize;
  }
  constructor() {
    super();
    this.onResize();
    this.element.classList.add("amll-lyric-player", "dom");
    if (this.disableSpring) this.element.classList.add(lyric_player_module_default.disableSpring);
    this.element.addEventListener("click", this.onMouseEventHandler, { signal: this.abortController.signal });
    this.element.addEventListener("contextmenu", this.onMouseEventHandler, { signal: this.abortController.signal });
  }
  rebuildStyle() {
  }
  setWordFadeWidth(value = 0.5) {
    super.setWordFadeWidth(value);
    for (const group of this.currentLyricGroups) {
      group.mainLine.updateMaskImageSync();
      group.bgLine?.updateMaskImageSync();
    }
  }
  createInterludeDots() {
    return new InterludeDotsEl();
  }
  createBottomLine() {
    return new BottomLineEl(this);
  }
  /**
  * 重新构建歌词行和时间状态
  *
  * 一般用于在调用 {@link setLyricProcessConfig} 更新配置后手动刷新视图，
  * 或在外部样式/DOM 结构发生改变后重置歌词视图
  *
  * @param initialTime 重建后对齐的初始时间（毫秒），默认使用当前播放进度
  */
  buildLyricGroups() {
    if (this.hasDuetLine) this.element.classList.add(lyric_player_module_default.hasDuetLine);
    else this.element.classList.remove(lyric_player_module_default.hasDuetLine);
    let currentGroup = null;
    for (let i = 0; i < this.processedLines.length; i++) {
      const line = this.processedLines[i];
      const lineEl = new LyricLineEl(this, line);
      this.lyricLinesIndexes.set(lineEl, i);
      if (!line.isBG || !currentGroup) {
        currentGroup = new LyricLineGroup(this, lineEl);
        this.currentLyricGroups.push(currentGroup);
        this.lyricGroupElementMap.set(currentGroup.element, currentGroup);
      } else currentGroup.addBgLine(lineEl);
    }
  }
  rebuildLyricView(initialTime = this.getCurrentTime()) {
    super.rebuildLyricView(initialTime);
    this.setLinePosXSpringParams({});
    this.setLinePosYSpringParams({});
    this.setLineScaleSpringParams({});
    this.update(0);
  }
  pause() {
    super.pause();
    this.element.classList.remove(lyric_player_module_default.playing);
    for (const group of this.currentLyricGroups) {
      group.mainLine.pause();
      group.bgLine?.pause();
    }
  }
  resume() {
    super.resume();
    this.element.classList.add(lyric_player_module_default.playing);
    for (const group of this.currentLyricGroups) {
      group.mainLine.resume();
      group.bgLine?.resume();
    }
  }
  update(delta = 0) {
    const d = Duration.min(Duration.fromMillis(delta), MAX_FRAME_DELTA);
    super.update(Duration.asMillis(d));
    if (!this.supportMaskImage) this.element.style.setProperty("--amll-player-time", `${this.getCurrentTime()}`);
    if (!this.isPageVisible) return;
    for (const group of this.currentLyricGroups) group.update(d);
    for (const group of this.currentLyricGroups) group.commitChanges();
  }
  dispose() {
    super.dispose();
    this.abortController.abort();
    this.element.remove();
    for (const group of this.currentLyricGroups) group.dispose();
  }
};
var auroraAmllNativeAnimate = globalThis[Symbol.for("aurora-lyrics.native-element-animate")];
var auroraAmllAnimationOptions = /* @__PURE__ */ new WeakMap();
function auroraAmllAnimate(element, frames, options) {
  const animate = auroraAmllNativeAnimate ?? element.animate;
  const animation = animate.call(element, frames, options);
  if (!animation.id && options.id) animation.id = options.id;
  auroraAmllAnimationOptions.set(animation, options);
  return animation;
}
function auroraAmllAnimationTiming(animation) {
  return auroraAmllAnimationOptions.get(animation) ?? animation.effect?.getComputedTiming?.();
}
export {
  LyricLineRenderMode,
  DomLyricPlayer as LyricPlayer
};
