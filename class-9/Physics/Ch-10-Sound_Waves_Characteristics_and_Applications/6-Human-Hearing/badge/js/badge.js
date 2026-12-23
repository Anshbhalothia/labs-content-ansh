BADGE.create({
    title: "Human Hearing",
    chapter: 10,
    topic: 6,
    class: 9,
    subject: "Physics",
    backLines: [
        "The Human Ear",
        "Hearing and Sound Detection"
    ],
    formula: "SOUND · EAR · HEARING",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Outer ear shape
        H.line([
            [C+20, C-110],
            [C+65, C-90],
            [C+90, C-45],
            [C+85, C+15],
            [C+55, C+65],
            [C+15, C+80],
            [C-10, C+55],
            [C-5, C+15],
            [C+25, C-5],
            [C+45, C+20],
            [C+25, C+40]
        ], p.line, 8);

        // Ear canal
        H.line([
            [C+15, C+15],
            [C-20, C+15],
            [C-55, C+25]
        ], p.pos, 7);

        // Sound waves entering the ear
        H.line([
            [C-85, C-35],
            [C-65, C-10],
            [C-85, C+15]
        ], p.pos, 6);

        H.line([
            [C-115, C-60],
            [C-85, C-10],
            [C-115, C+40]
        ], p.pos, 6);

        // Sound transmission direction
        H.arrow(C-65, C+75, C-10, C+75, p.pos, 6);
    }
});