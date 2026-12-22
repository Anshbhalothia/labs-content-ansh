BADGE.create({
    title: "Sound Needs a Medium",
    chapter: 10,
    topic: 2,
    class: 9,
    subject: "Physics",
    backLines: [
        "Sound Transmission",
        "The Need for a Medium"
    ],
    formula: "SOUND · MEDIUM · PARTICLES",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central sound source
        H.line([
            [C-12, C-65],
            [C-12, C+65],
            [C+12, C+65],
            [C+12, C-65]
        ], p.line, 8);

        // Sound waves on the left
        H.line([
            [C-35, C-65],
            [C-55, C-40],
            [C-35, C-15]
        ], p.pos, 6);

        H.line([
            [C-65, C-95],
            [C-95, C-40],
            [C-65, C+15]
        ], p.pos, 6);

        // Sound waves on the right
        H.line([
            [C+35, C-65],
            [C+55, C-40],
            [C+35, C-15]
        ], p.pos, 6);

        H.line([
            [C+65, C-95],
            [C+95, C-40],
            [C+65, C+15]
        ], p.pos, 6);

        // Particles representing the medium
        H.line([
            [C-100, C+95],
            [C-75, C+95],
            [C-50, C+95],
            [C-25, C+95],
            [C, C+95],
            [C+25, C+95],
            [C+50, C+95],
            [C+75, C+95],
            [C+100, C+95]
        ], p.pos, 7);

        // Sound transmission direction
        H.arrow(C-105, C+125, C-45, C+125, p.pos, 7);
        H.arrow(C+45, C+125, C+105, C+125, p.pos, 7);
    }
});