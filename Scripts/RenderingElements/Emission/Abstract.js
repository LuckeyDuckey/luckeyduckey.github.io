class EmissionAbstract {
    constructor(WebGL2, Width, Height) {
        this.WebGL2 = WebGL2;
        this.Width = Width;
        this.Height = Height;

        this.Texture = this.WebGL2.createTexture();
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, this.Texture);

        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_MIN_FILTER, this.WebGL2.LINEAR);
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_MAG_FILTER, this.WebGL2.LINEAR);
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_WRAP_S, this.WebGL2.CLAMP_TO_EDGE);
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_WRAP_T, this.WebGL2.CLAMP_TO_EDGE);

        this.WebGL2.texImage2D(this.WebGL2.TEXTURE_2D, 0, this.WebGL2.RGBA8, this.Width, this.Height, 0, this.WebGL2.RGBA, this.WebGL2.UNSIGNED_BYTE, null);
    }

    Update(ProgramTime) {
        throw new Error("Child classes must implement Update()");
    }
}
