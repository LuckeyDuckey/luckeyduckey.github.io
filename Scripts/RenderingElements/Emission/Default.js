class EmissionDefault extends EmissionAbstract {
    constructor(WebGL2) {
        super(WebGL2, 1, 1);

        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, this.Texture);
        this.WebGL2.texSubImage2D(this.WebGL2.TEXTURE_2D, 0, 0, 0, 1, 1, this.WebGL2.RGBA, this.WebGL2.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    }

    Update(ProgramTime) {
        return;
    }
}
