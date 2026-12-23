class FrameBuffer {
    constructor(WebGL2, TextureDefinitions = []) {
        this.WebGL2 = WebGL2;
        this.TextureDefinitions = TextureDefinitions;
    }

    Initialize(Width, Height) {
        if (this.Width === Width && this.Height === Height) {
            return;
        }
        this.Width = Width;
        this.Height = Height;

        // Create the textures
        if (this.Textures) {
            this.Textures.values().forEach(Texture => this.WebGL2.deleteTexture(Texture));
        }

        this.Textures = [];
        for (let TextureDefinition of this.TextureDefinitions) {
            this.Textures[TextureDefinition.Name] = this.CreateTexture(
                TextureDefinition.InternalFormat,
                TextureDefinition.ExternalFormat,
                TextureDefinition.DataType,
                TextureDefinition.Filter ?? this.WebGL2.NEAREST,
                TextureDefinition.Wrap ?? this.WebGL2.CLAMP_TO_EDGE,
            );
        }
        
        // Create the frame buffer
        if (!this.FrameBuffer) {
            this.FrameBuffer = this.WebGL2.createFramebuffer();
        }

        this.WebGL2.bindFramebuffer(this.WebGL2.FRAMEBUFFER, this.FrameBuffer);
        this.WebGL2.drawBuffers(
            this.TextureDefinitions.map(TextureDefinition => {
                this.WebGL2.framebufferTexture2D(
                    this.WebGL2.FRAMEBUFFER,
                    TextureDefinition.Attachment,
                    this.WebGL2.TEXTURE_2D,
                    this.Textures[TextureDefinition.Name],
                    0,
                );
                return TextureDefinition.Attachment;
            }).filter(Attachment => Attachment !== this.WebGL2.DEPTH_ATTACHMENT)
        );

        const FrameBufferStatus = this.WebGL2.checkFramebufferStatus(this.WebGL2.FRAMEBUFFER);
        if (FrameBufferStatus !== this.WebGL2.FRAMEBUFFER_COMPLETE) {
            throw new Error(`Framebuffer is incomplete: ${FrameBufferStatus}`);
        }
    }

    CreateTexture(InternalFormat, ExternalFormat, DataType, Filter, Wrap) {
        const Texture = this.WebGL2.createTexture();
        this.WebGL2.bindTexture(this.WebGL2.TEXTURE_2D, Texture);
        this.WebGL2.texImage2D(this.WebGL2.TEXTURE_2D, 0, InternalFormat, this.Width, this.Height, 0, ExternalFormat, DataType, null);
        
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_MAG_FILTER, Filter);
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_MIN_FILTER, Filter);

        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_WRAP_S, Wrap);
        this.WebGL2.texParameteri(this.WebGL2.TEXTURE_2D, this.WebGL2.TEXTURE_WRAP_T, Wrap);
        
        return Texture;
    }
}
