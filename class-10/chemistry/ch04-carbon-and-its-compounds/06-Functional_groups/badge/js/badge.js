BADGE.create({
    title: "Functional Groups",
    chapter: 4,
    topic: 6,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Functional Groups",
        "Alcohol · Aldehyde · Ketone",
        "Carboxylic Acid · Halogens"
    ],
    formula: "-OH · -CHO · >C=O · -COOH",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // Central carbon atom
        H.sphere(C, C, 30, -1);

        // Hydroxyl group (-OH)
        H.line([
            [C, C],
            [C-85, C-65]
        ], p.pos, 7);

        H.sphere(C-85, C-65, 23, 1);
        H.line([
            [C-85, C-65],
            [C-125, C-105]
        ], p.line, 5);

        H.sphere(C-125, C-105, 17, -1);

        // Aldehyde group (-CHO)
        H.line([
            [C, C],
            [C+85, C-65]
        ], p.pos, 7);

        H.line([
            [C+85, C-65],
            [C+125, C-105]
        ], p.line, 5);

        H.line([
            [C+91, C-59],
            [C+131, C-99]
        ], p.line, 4);

        H.sphere(C+85, C-65, 22, 1);

        // Ketone group (>C=O)
        H.line([
            [C, C],
            [C, C+85]
        ], p.pos, 7);

        H.line([
            [C-7, C+85],
            [C-7, C+135]
        ], p.line, 5);

        H.line([
            [C+7, C+85],
            [C+7, C+135]
        ], p.line, 5);

        H.sphere(C, C+85, 22, -1);
        H.sphere(C, C+145, 18, 1);

        // Carboxyl group (-COOH)
        H.line([
            [C, C],
            [C-85, C+85]
        ], p.pos, 7);

        H.sphere(C-85, C+85, 22, -1);

        H.line([
            [C-85, C+85],
            [C-135, C+85]
        ], p.line, 5);

        H.sphere(C-150, C+85, 17, 1);

        H.line([
            [C-85, C+85],
            [C-85, C+135]
        ], p.line, 5);

        H.sphere(C-85, C+145, 17, 1);

        // Halogen group indicator
        H.line([
            [C+85, C+85],
            [C+135, C+125]
        ], p.line, 6);

        H.sphere(C+145, C+135, 20, -1);
    }
});