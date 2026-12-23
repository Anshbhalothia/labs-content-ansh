BADGE.create({
    title: "Force as the Cause of Acceleration",
    chapter: 6,
    topic: 4,
    class: 9,
    subject: "Physics",
    backLines: [
        "Force as the Cause of Acceleration",
        "Newton's Second Law of Motion"
    ],
    formula: "F = ma · FORCE · ACCELERATION",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Moving object
        H.line([
            [C-45, C-45],
            [C+35, C-45],
            [C+55, C],
            [C+35, C+45],
            [C-45, C+45],
            [C-45, C-45]
        ], p.line, 7);

        // Applied force arrow
        H.arrow(C-110, C, C+125, C, p.pos, 11);

        // Acceleration arrow
        H.arrow(C-20, C-100, C+105, C-100, p.pos, 8);

        // Ground/reference line
        H.line([
            [C-165, C+75],
            [C+165, C+75]
        ], p.line, 5);

        // Motion reference points
        H.sphere(C-55, C+75, 8, 1);
        H.sphere(C+55, C+75, 8, -1);

        // Formula representation
        H.line([
            [C-65, C+125],
            [C+65, C+125]
        ], p.line, 5);
    }
});