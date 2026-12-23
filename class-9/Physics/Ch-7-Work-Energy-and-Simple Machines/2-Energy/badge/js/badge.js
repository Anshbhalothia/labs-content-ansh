BADGE.create({
    title: "Energy",
    chapter: 7,
    topic: 2,
    class: 9,
    subject: "Physics",
    backLines: [
        "Energy",
        "Forms and Transfer of Energy"
    ],
    formula: "ENERGY · WORK · JOULE",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central energy symbol (lightning bolt)
        H.line([
            [C+15, C-120],
            [C-65, C+5],
            [C-10, C+5],
            [C-25, C+120],
            [C+65, C-15],
            [C+10, C-15],
            [C+15, C-120]
        ], p.pos, 9);

        // Energy rays
        H.line([
            [C-120, C-100],
            [C-85, C-65]
        ], p.line, 6);

        H.line([
            [C+120, C-100],
            [C+85, C-65]
        ], p.line, 6);

        H.line([
            [C-145, C+20],
            [C-100, C+20]
        ], p.line, 6);

        H.line([
            [C+100, C+20],
            [C+145, C+20]
        ], p.line, 6);

        H.line([
            [C-105, C+115],
            [C-75, C+85]
        ], p.line, 6);

        H.line([
            [C+105, C+115],
            [C+75, C+85]
        ], p.line, 6);
    }
});