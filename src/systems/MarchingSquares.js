/**
 * Marching Squares - Trace contours from binary image
 * Finds outlines of blocked regions in mask
 */

export class MarchingSquares {
    constructor(imageData, threshold = 128) {
        this.imageData = imageData;
        this.width = imageData.width;
        this.height = imageData.height;
        this.threshold = threshold;
    }

    /**
     * Check if pixel is blocked (black)
     */
    isBlocked(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return false;
        const idx = (y * this.width + x) * 4;
        return this.imageData.data[idx] < this.threshold;
    }

    /**
     * Get marching square case for a 2x2 cell
     */
    getSquareValue(x, y) {
        let value = 0;
        if (this.isBlocked(x, y)) value |= 1;
        if (this.isBlocked(x + 1, y)) value |= 2;
        if (this.isBlocked(x + 1, y + 1)) value |= 4;
        if (this.isBlocked(x, y + 1)) value |= 8;
        return value;
    }

    /**
     * Trace all contours in the mask
     */
    traceContours(step = 4) {
        const contours = [];
        const visited = new Set();

        // Scan for boundary cells
        for (let y = 0; y < this.height - 1; y += step) {
            for (let x = 0; x < this.width - 1; x += step) {
                const value = this.getSquareValue(x, y);

                // Skip empty or solid cells
                if (value === 0 || value === 15) continue;

                const key = `${x},${y}`;
                if (visited.has(key)) continue;

                // Found boundary - trace contour
                const contour = this.traceContour(x, y, step, visited);
                if (contour && contour.length > 3) {
                    contours.push(contour);
                }
            }
        }

        return contours;
    }

    /**
     * Trace a single contour starting from a boundary cell
     */
    traceContour(startX, startY, step, visited) {
        const points = [];
        const maxSteps = 10000; // Prevent infinite loops
        let steps = 0;

        let x = startX;
        let y = startY;
        let prevDir = null;

        // Trace until we return to start or hit max steps
        do {
            visited.add(`${x},${y}`);
            const value = this.getSquareValue(x, y);

            // Add point for this cell
            const point = this.getCellCenter(x, y, value, step);
            if (point) {
                points.push(point);
            }

            // Move to next cell following the boundary
            const nextPos = this.getNextCell(x, y, value, prevDir, step);
            if (!nextPos) break;

            prevDir = nextPos.dir;
            x = nextPos.x;
            y = nextPos.y;

            steps++;
        } while ((x !== startX || y !== startY) && steps < maxSteps);

        return points;
    }

    /**
     * Get center point of cell based on marching square case
     */
    getCellCenter(x, y, value, step) {
        // Simplified - return corner points based on case
        switch (value) {
            case 1: return { x: x, y: y + step };
            case 2: return { x: x + step, y: y };
            case 3: return { x: x + step / 2, y: y };
            case 4: return { x: x + step, y: y + step };
            case 6: return { x: x + step, y: y + step / 2 };
            case 7: return { x: x + step, y: y };
            case 8: return { x: x, y: y + step };
            case 9: return { x: x, y: y + step / 2 };
            case 11: return { x: x + step / 2, y: y + step };
            case 12: return { x: x + step / 2, y: y + step };
            case 14: return { x: x, y: y + step / 2 };
            default: return { x: x + step / 2, y: y + step / 2 };
        }
    }

    /**
     * Get next cell to visit when tracing
     */
    getNextCell(x, y, value, prevDir, step) {
        // Simple navigation - move based on marching square case
        const moves = {
            1: { x: x - step, y: y, dir: 'left' },
            2: { x: x, y: y - step, dir: 'up' },
            4: { x: x + step, y: y, dir: 'right' },
            8: { x: x, y: y + step, dir: 'down' },
            3: { x: x, y: y - step, dir: 'up' },
            6: { x: x + step, y: y, dir: 'right' },
            9: { x: x - step, y: y, dir: 'left' },
            12: { x: x, y: y + step, dir: 'down' }
        };

        return moves[value] || null;
    }

    /**
     * Simplify polygon by removing collinear points
     */
    static simplifyPolygon(points, tolerance = 2) {
        if (points.length < 3) return points;

        const simplified = [points[0]];

        for (let i = 1; i < points.length - 1; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const next = points[i + 1];

            // Check if points are roughly collinear
            const dx1 = curr.x - prev.x;
            const dy1 = curr.y - prev.y;
            const dx2 = next.x - curr.x;
            const dy2 = next.y - curr.y;

            const cross = Math.abs(dx1 * dy2 - dy1 * dx2);

            if (cross > tolerance) {
                simplified.push(curr);
            }
        }

        simplified.push(points[points.length - 1]);
        return simplified;
    }
}
