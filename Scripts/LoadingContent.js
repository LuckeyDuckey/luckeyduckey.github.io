class LoadingContent {
    async Initialize() {
        this.LoadingContent = document.getElementById("LoadingContent");
        this.LoadingDots = document.querySelectorAll(".LoadingDot");

        return this;
    }

    Execute(ProgramTime = 0.0) {
        const LoadingAnimationTime = ProgramTime * 2.0;
        const LoadingAnimationRadius = parseFloat(getComputedStyle(this.LoadingDots[0]).width) * 0.8;

        this.LoadingDots.forEach((LoadingDotElement, LoadingDotIndex) => {
            const LoadingDotPosition = this.GetDotPosition(LoadingDotIndex, LoadingAnimationTime);
            LoadingDotElement.style.transform = `translate(
                ${LoadingDotPosition[0] * LoadingAnimationRadius}px,
                ${-LoadingDotPosition[1] * LoadingAnimationRadius}px
            )`;
        });

        if (ActiveContentType === -1) {
            requestAnimationFrame((ProgramTime) => this.Execute(ProgramTime * 0.001));
        } else {
            this.LoadingContent.classList.add("FadeOut");
        }
    }

    GetDotPosition(LoadingDotIndex, LoadingAnimationTime) {
        let PivotVertexIndex = Math.floor(LoadingAnimationTime) % 6;
        let StartVertexIndex = LoadingDotIndex * 2 + Math.floor(LoadingAnimationTime) % 2;
        let EndVertexIndex = StartVertexIndex + ((Direction) => Direction ? Math.sign(Direction) *
            Math.pow(-1, Math.abs(Direction) / 2) : 3)(StartVertexIndex - PivotVertexIndex);

        let StartVertexPosition = ((Angle) => [Math.sin(Angle), Math.cos(Angle)])(StartVertexIndex * Math.PI / 3);
        let EndVertexPosition = ((Angle) => [Math.sin(Angle), Math.cos(Angle)])(EndVertexIndex * Math.PI / 3);
        let ContentIterpolator = 0.5 - 0.5 * Math.cos(Math.PI * (LoadingAnimationTime % 1));

        let DiameterVector = [EndVertexPosition[0] - StartVertexPosition[0], EndVertexPosition[1] - StartVertexPosition[1]];
        let DiameterVectorIterpolator = StartVertexIndex === PivotVertexIndex ?
            ContentIterpolator : 0.5 - 0.5 * Math.cos(ContentIterpolator * Math.PI);

        let TangentVector = ((Direction) => [-DiameterVector[1] * Direction, DiameterVector[0] * Direction])(EndVertexIndex - StartVertexIndex);
        let TangentVectorIterpolator = StartVertexIndex === PivotVertexIndex ?
            0 : Math.sin(ContentIterpolator * Math.PI);
        
        return [
            StartVertexPosition[0] + DiameterVector[0] * DiameterVectorIterpolator + TangentVector[0] * TangentVectorIterpolator,
            StartVertexPosition[1] + DiameterVector[1] * DiameterVectorIterpolator + TangentVector[1] * TangentVectorIterpolator,
        ];
    }
}
