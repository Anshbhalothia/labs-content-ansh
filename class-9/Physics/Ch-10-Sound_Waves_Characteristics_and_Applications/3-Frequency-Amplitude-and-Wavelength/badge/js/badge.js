BADGE.create({
    title: "Frequency, Amplitude and Wavelength",
    chapter: 10,
    topic: 3,
    class: 9,
    subject: "Physics",
    backLines: [
        "Wave Characteristics",
        "Frequency and Amplitude"
    ],
    formula: "FREQUENCY · AMPLITUDE · WAVELENGTH",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central wave pattern
        H.line([
            [C-120, C],
            [C-90, C-45],
            [C-60, C-65],
            [C-30, C-45],
            [C, C],
            [C+30, C+45],
            [C+60, C+65],
            [C+90, C+45],
            [C+120, C]
        ], p.line, 7);

        // Amplitude indicator
        H.arrow(C-105, C, C-105, C-65, p.pos, 6);
        H.arrow(C-105, C-65, C-105, C, p.pos, 6);

        // Wavelength indicator
        H.arrow(C-60, C+100, C+60, C+100, p.pos, 6);
        H.arrow(C+60, C+100, C-60, C+100, p.pos, 6);

        // Frequency wave markers
        H.line([
            [C-90, C-100],
            [C-75, C-115],
            [C-60, C-100]
        ], p.pos, 5);

        H.line([
            [C+60, C-100],
            [C+75, C-115],
            [C+90, C-100]
        ], p.pos, 5);
    }
});