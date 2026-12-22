BADGE.create({
    title: "Reverberation and Echolocation",
    chapter: 10,
    topic: 5,
    class: 9,
    subject: "Physics",
    backLines: [
        "Sound Reflection",
        "Communication and Measurement"
    ],
    formula: "REFLECTION · ECHO · DISTANCE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Sound source
        H.line([
            [C-110, C-35],
            [C-75, C-35],
            [C-45, C-65],
            [C-45, C+65],
            [C-75, C+35],
            [C-110, C+35],
            [C-110, C-35]
        ], p.line, 7);

        // Sound waves travelling forward
        H.line([
            [C-20, C-55],
            [C+10, C-25],
            [C-20, C+5]
        ], p.pos, 6);

        H.line([
            [C+5, C-80],
            [C+50, C-25],
            [C+5, C+30]
        ], p.pos, 6);

        // Reflecting surface
        H.line([
            [C+105, C-110],
            [C+105, C+110]
        ], p.line, 9);

        // Reflected sound waves
        H.line([
            [C+75, C+55],
            [C+50, C+25],
            [C+75, C-5]
        ], p.pos, 6);

        H.line([
            [C+55, C+85],
            [C+15, C+25],
            [C+55, C-35]
        ], p.pos, 6);

        // Direction of sound transmission
        H.arrow(C-25, C+115, C+85, C+115, p.pos, 6);
    }
});