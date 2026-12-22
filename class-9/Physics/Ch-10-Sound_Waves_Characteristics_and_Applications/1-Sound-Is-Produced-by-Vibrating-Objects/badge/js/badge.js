BADGE.create({
    title: "Sound Is Produced by Vibrating Objects",
    chapter: 10,
    topic: 1,
    class: 9,
    subject: "Physics",
    backLines: [
        "Sound Production",
        "Vibrations and Sound Waves"
    ],
    formula: "VIBRATION · SOUND · ENERGY",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central vibrating tuning fork
        H.line([
            [C-15, C+110],
            [C-15, C-100]
        ], p.line, 9);

        H.line([
            [C+15, C+110],
            [C+15, C-100]
        ], p.line, 9);

        // Tuning fork base
        H.line([
            [C-15, C+110],
            [C, C+130],
            [C+15, C+110]
        ], p.pos, 8);

        // Sound waves on left
        H.line([
            [C-45, C-90],
            [C-70, C-65],
            [C-45, C-40]
        ], p.pos, 6);

        H.line([
            [C-80, C-115],
            [C-110, C-65],
            [C-80, C-15]
        ], p.pos, 6);

        // Sound waves on right
        H.line([
            [C+45, C-90],
            [C+70, C-65],
            [C+45, C-40]
        ], p.pos, 6);

        H.line([
            [C+80, C-115],
            [C+110, C-65],
            [C+80, C-15]
        ], p.pos, 6);

        // Vibration indicators
        H.arrow(C-15, C-140, C-55, C-140, p.pos, 7);
        H.arrow(C+15, C-140, C+55, C-140, p.pos, 7);

        // Vibration markers
        H.sphere(C-15, C-100, 8, 1);
        H.sphere(C+15, C-100, 8, -1);
    }
});