BADGE.create({
    title: "Power",
    chapter: 7,
    topic: 3,
    class: 9,
    subject: "Physics",
    backLines: [
        "Power",
        "Rate of Doing Work"
    ],
    formula: "P = W / t · WATT · ENERGY",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central power symbol (lightning bolt)
        H.line([
            [C+20, C-120],
            [C-65, C+5],
            [C-10, C+5],
            [C-25, C+120],
            [C+70, C-20],
            [C+15, C-20],
            [C+20, C-120]
        ], p.pos, 9);

        // Energy rays
        H.line([
            [C-120, C-95],
            [C-85, C-65]
        ], p.line, 6);

        H.line([
            [C+120, C-95],
            [C+85, C-65]
        ], p.line, 6);

        H.line([
            [C-145, C+15],
            [C-100, C+15]
        ], p.line, 6);

        H.line([
            [C+100, C+15],
            [C+145, C+15]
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