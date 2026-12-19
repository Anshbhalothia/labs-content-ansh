BADGE.create({
    title: "Ethanol and Ethanoic Acid",
    chapter: 4,
    topic: 9,
    class: 10,
    subject: "Chemistry",
    backLines: [
        "Ethanol · Ethanoic Acid",
        "Alcohol · Carboxylic Acid",
        "Oxidation · Esterification"
    ],
    formula: "C2H5OH → CH3COOH",
    particles: "mixed",

    emblem: function(ctx, p, H) {
        var C = H.C;

        // ETHANOL: C2H5OH
        // Two carbon atoms
        H.line([
            [C-115, C-65],
            [C-55, C-65]
        ], p.pos, 7);

        H.sphere(C-115, C-65, 22, -1);
        H.sphere(C-55, C-65, 22, -1);

        // Hydroxyl group (-OH)
        H.line([
            [C-55, C-65],
            [C-5, C-65]
        ], p.line, 6);

        H.sphere(C+5, C-65, 20, 1);

        H.line([
            [C+5, C-65],
            [C+45, C-105]
        ], p.line, 5);

        H.sphere(C+45, C-105, 16, -1);

        // ETHANOIC ACID: CH3COOH
        // Carbon chain
        H.line([
            [C-105, C+75],
            [C-45, C+75]
        ], p.pos, 7);

        H.sphere(C-105, C+75, 22, -1);
        H.sphere(C-45, C+75, 22, -1);

        // Double bond with oxygen
        H.line([
            [C-45, C+75],
            [C-45, C+20]
        ], p.line, 5);

        H.line([
            [C-37, C+75],
            [C-37, C+20]
        ], p.line, 5);

        H.sphere(C-45, C+10, 18, 1);

        // Single bond with hydroxyl oxygen
        H.line([
            [C-45, C+75],
            [C+15, C+75]
        ], p.line, 5);

        H.sphere(C+25, C+75, 18, 1);

        // Hydrogen attached to hydroxyl oxygen
        H.line([
            [C+25, C+75],
            [C+65, C+115]
        ], p.line, 5);

        H.sphere(C+75, C+125, 16, -1);

        // Oxidation connection
        H.arrow(
            C+85, C-25,
            C+85, C+35,
            p.pos,
            7
        );

        // Esterification concept
        // Alcohol + Carboxylic acid → Ester + Water
        H.line([
            [C-100, C+165],
            [C-35, C+165]
        ], p.pos, 6);

        H.sphere(C-100, C+165, 16, 1);
        H.sphere(C-35, C+165, 16, 1);

        H.arrow(
            C-15, C+165,
            C+55, C+165,
            p.pos,
            7
        );

        H.sphere(C+85, C+165, 20, -1);
        H.sphere(C+135, C+165, 20, 1);
    }
});