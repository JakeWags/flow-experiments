// Jos Stam style fluid solver
class FluidSolver {
    // NUM_CELLS is the number of cells in a single dimension
    constructor(NUM_CELLS, dt, diff, iterations) {
        this.N = NUM_CELLS;
        this.dt = dt;
        this.diff = diff;
        this.iterations = iterations;

        // total number of cells with 2 row/col padding
        this.NUM_CELLS = (this.N + 2) * (this.N + 2);

        this.testField = new Float32Array(this.NUM_CELLS);
        this.u = new Float32Array(this.NUM_CELLS); // x-velocity
        this.v = new Float32Array(this.NUM_CELLS); // y-velocity
        this.p = new Float32Array(this.NUM_CELLS); // density

        // buffers for storing the untouched array during solve
        this.uPrev = new Float32Array(this.NUM_CELLS); // x-velocity
        this.vPrev = new Float32Array(this.NUM_CELLS); // y-velocity
        this.pPrev = new Float32Array(this.NUM_CELLS); // density
    }

    IX(i, j) {
        return ((i + (this.N+2) * j))
    }

    ///////////////////////////////////////////////////////////////
    // STEPS
    ///////////////////////////////////////////////////////////////
    diffuseStep() {
        this.pPrev.set(this.p);
        this.diffuse(0, this.p, this.pPrev);
        this.pPrev.set(this.p);
        this.advect(0, this.p, this.pPrev, this.u, this.v);
    }

    velocityStep() {
        this.uPrev.set(this.u);
        this.vPrev.set(this.v);
        this.diffuse(1, this.u, this.uPrev);
        this.diffuse(2, this.v, this.vPrev);
        this.project(this.u, this.v, this.uPrev, this.vPrev);

        this.uPrev.set(this.u);
        this.vPrev.set(this.v);
        this.advect(1, this.u, this.uPrev, this.uPrev, this.vPrev);
        this.advect(2, this.v, this.vPrev, this.uPrev, this.vPrev);
        this.project(this.u, this.v, this.uPrev, this.vPrev);
    }

    ///////////////////////////////////////////////////////////////
    // Diffusion, Advection, Projection
    ///////////////////////////////////////////////////////////////
    // diffuse solver using linear Gauss-Seidel relaxation
    diffuse(b, x, x0) {
        const a = this.dt*this.diff*this.N*this.N;
        
        this.gaussSeidelLinearSolve(b, x, x0, a, 1+(4*a));
    }

    // Semi-Lagrangian advection (from Stam)
    advect(b, d, d0, u, v) {
        // dt0 represents grid cells
        const dt0 = this.dt * this.N;
        
        for(let i = 1; i <= this.N; i++) {
            for (let j = 1; j <= this.N; j++) {
                // backtrace along one time step
                let x = i - dt0 * u[this.IX(i,j)];
                let y = j - dt0 * v[this.IX(i,j)];

                // clamp x
                if (x < 0.5)
                    x = 0.5;
                if (x > this.N + 0.5)
                    x = this.N + 0.5;

                const i0 = Math.floor(x);
                const i1 = i0 + 1;

                // clamp y
                if (y < 0.5)
                    y = 0.5;
                if (y > this.N + 0.5)
                    y = this.N + 0.5;

                const j0 = Math.floor(y);
                const j1 = j0 + 1;
                const s1 = x - i0;
                const s0 = 1 - s1;
                const t1 = y - j0;
                const t0 = 1 - t1;

                // Bilinear interpolation
                d[this.IX(i, j)] = s0 * (t0 * d0[this.IX(i0, j0)] + t1 * d0[this.IX(i0, j1)]) +
                    s1 * (t0 * d0[this.IX(i1, j0)] + t1 * d0[this.IX(i1, j1)]);
            }
        }
        this.setBoundary(b, d);
    }

    // velocity fields should be mass conserving
    // so we calculate the velocity's divergence, solve for the pressure gradient, then subtract taht from the velocity field
    project(u, v, p, div) {
        for(let i = 1; i <= this.N; i++) {
            for(let j = 1; j <= this.N; j++) {
                div[this.IX(i,j)] = -0.5*(u[this.IX(i+1,j)]-u[this.IX(i-1,j)]+v[this.IX(i,j+1)]-v[this.IX(i,j-1)])/this.N;
                p[this.IX(i,j)] = 0;
            }
        }

        this.setBoundary(0, div);
        this.setBoundary(0, p);

        this.gaussSeidelLinearSolve(0, p, div, 1, 4 );

        for(let i = 1; i <= this.N; i++) {
            for(let j = 1; j <= this.N; j++) {
                u[this.IX(i,j)] -= 0.5*this.N*(p[this.IX(i+1,j)]-p[this.IX(i-1,j)]);
                v[this.IX(i,j)] -= 0.5*this.N*(p[this.IX(i,j+1)]-p[this.IX(i,j-1)]);
            }
        }
        this.setBoundary(1, u);
        this.setBoundary(2, v);
    }

    // Gauss-Seidel Relaxtion method for linear solving
    // params:
    //  b  - boundary
    //  x  - current array
    //  x0 - previous array
    //  a  - neighbor weight
    gaussSeidelLinearSolve(b, x, x0, a, c) {
        for (let k = 0; k < this.iterations; k++) {
            for (let i = 1; i <= this.N; i++) {
                for (let j = 1; j <= this.N; j++) {
                    x[this.IX(i,j)] = (x0[this.IX(i,j)] + a*(x[this.IX(i-1,j)]+x[this.IX(i+1,j)]+
x[this.IX(i,j-1)]+x[this.IX(i,j+1)]))/c;
                }
            }
            this.setBoundary(b,x);
        }
    }

    // Set boundary condition as the walls
    setBoundary(b, x) {
        for (let i = 1; i <= this.N; i++) {
            x[this.IX(0, i)] = (b === 1) ?
                -x[this.IX(1, i)] : x[this.IX(1, i)];

            x[this.IX(this.N + 1, i)] = (b === 1) ?
                -x[this.IX(this.N, i)] : x[this.IX(this.N, i)];

            x[this.IX(i, 0)] = (b === 2) ?
                -x[this.IX(i, 1)] : x[this.IX(i, 1)];

            x[this.IX(i, this.N + 1)] = (b === 2) ?
                -x[this.IX(i, this.N)] : x[this.IX(i, this.N)];
        }

        x[this.IX(0, 0)] = 0.5 * (x[this.IX(1, 0)] + x[this.IX(0, 1)]);
        x[this.IX(0, this.N + 1)] = 0.5 * (x[this.IX(1, this.N + 1)] + x[this.IX(0, this.N)]);
        x[this.IX(this.N + 1, 0)] = 0.5 * (x[this.IX(this.N, 0)] + x[this.IX(this.N + 1, 1)]);
        x[this.IX(this.N + 1, this.N + 1)] = 0.5 * (x[this.IX(this.N, this.N + 1)] + x[this.IX(this.N + 1, this.N)]);
    }

    // debugging function for a fake generic scalar field
    makeFakeField(fakeField) {
        if (fakeField) {
            this.testField = fakeField;
            return;
        }

        // default fake field is a 0-1 decimal value increasing as x and y increase
        for (let i = 1; i <= this.N; i++) {
            for (let j = 1; j <= this.N; j++) {
                this.testField[this.IX(i, j)] = (((i - 1) / (this.N - 1)) + ((j - 1) / (this.N - 1))) * 0.5;
            }
        }
    }

    // debugging function for a fake velocity field (swirl)
    makeFakeVelocityField(fakeU, fakeV) {
        if (fakeU && fakeV) {
            this.u = fakeU;
            this.v = fakeV;
            return;
        }

        // Normalized center of interior grid [1..N]
        const mid = (this.N + 1) * 0.5;
        const invRadius = 2.0 / this.N;

        for (let j = 1; j <= this.N; j++) {
            for (let i = 1; i <= this.N; i++) {
                // Normalized coordinates in [-1, 1]
                const nx = (i - mid) * invRadius;
                const ny = (j - mid) * invRadius;

                const idx = this.IX(i, j);
                // Counter-clockwise / clockwise swirl (-ny, nx) scaled by 0.05
                this.u[idx] = -ny * 0.05;
                this.v[idx] = nx * 0.05;
            }
        }
    }
}
