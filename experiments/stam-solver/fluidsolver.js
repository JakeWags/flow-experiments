// Jos Stam style fluid solver
class FluidSolver {
    // NUM_CELLS is the number of cells in a single dimension
    constructor(NUM_CELLS) {
        this.N = NUM_CELLS;

        // total number of cells with 2 row/col padding
        this.NUM_CELLS = (this.N + 2) * (this.N + 2);

        this.testField = new Float32Array(this.NUM_CELLS);
        this.u = new Float32Array(this.NUM_CELLS); // x-velocity
        this.v = new Float32Array(this.NUM_CELLS); // y-velocity
        this.p = new Float32Array(this.NUM_CELLS); // density
    }

    IX(i, j) {
        return ((i + (this.N+2) * j))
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