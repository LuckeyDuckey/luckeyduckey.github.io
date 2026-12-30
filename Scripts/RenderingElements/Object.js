class Object {
    constructor(WebGL2, Transform, Mesh, Materials, Emission) {
        this.WebGL2 = WebGL2;
        
        this.Transform = Transform;
        this.Mesh = Mesh;
        this.Materials = Materials;
        this.Emission = Emission;

        this.VertexBuffer = this.WebGL2.createBuffer();
        this.WebGL2.bindBuffer(this.WebGL2.ARRAY_BUFFER, this.VertexBuffer);
        this.WebGL2.bufferData(this.WebGL2.ARRAY_BUFFER, this.Mesh, this.WebGL2.STATIC_DRAW);

        this.VertexArray = this.WebGL2.createVertexArray();
        this.WebGL2.bindVertexArray(this.VertexArray);

        this.WebGL2.enableVertexAttribArray(0);
        this.WebGL2.vertexAttribPointer(0, 3, this.WebGL2.FLOAT, false, 36, 0);
        this.WebGL2.enableVertexAttribArray(1);
        this.WebGL2.vertexAttribPointer(1, 3, this.WebGL2.FLOAT, false, 36, 12);
        this.WebGL2.enableVertexAttribArray(2);
        this.WebGL2.vertexAttribPointer(2, 2, this.WebGL2.FLOAT, false, 36, 24);
        this.WebGL2.enableVertexAttribArray(3);
        this.WebGL2.vertexAttribPointer(3, 1, this.WebGL2.FLOAT, false, 36, 32);
    }

    Update(ProgramTime) {
        // Geometry is hidden when the screen is vertical so skip this function
        if (VerticalContentQuery.matches && ProgramTime !== 0.0) {
            return;
        }

        this.Transform.Update();
        this.Emission.Update(ProgramTime);
    }
}
