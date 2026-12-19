// Jos Stam style fluid solver
class FluidSolver {
    // NUM_CELLS is the number of cells in a single dimension
    constructor(NUM_CELLS) {
        this.N = NUM_CELLS;

        // total number of cells with 2 row/col padding
        this.NUM_CELLS = (this.N + 2) * (this.N + 2);

        this.testField = new Float32Array(this.NUM_CELLS);
    }

    IX(i, j) {
        return ((i + (this.N+2) * j))
    }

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
}