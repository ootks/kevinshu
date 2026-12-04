/* Shared reveal.js configuration for every deck in this directory.
   Load after reveal.min.js and plugin/math.min.js. Edit the options and the
   MathJax macros here once, rather than in each presentation. */
Reveal.initialize({
    history: true,
    transition: 'linear',

    mathjax2: {
        config: 'TeX-AMS_HTML-full',
        TeX: {
            // Custom LaTeX macros, usable in any slide as \R, \set{x}{x > 0}, ...
            Macros: {
                R: '\\mathbb{R}',
                Z: '\\mathbb{Z}',
                set: [ '\\left\\{#1 \\; ; \\; #2\\right\\}', 2 ],
                SO: '\\text{SO}',
                tr: '\\text{tr}',
                conv: '\\text{conv}',
                rank: '\\text{rank}',
                St: '\\text{St}',
                Gr: '\\text{Gr}',
                C: '\\mathbb{C}',
                diag: '\\mathop{\\rm diag}',
                argmin: '\\mathop{\\rm argmin}\\limits',
                argmax: '\\mathop{\\rm argmax}\\limits',
            }
        }
    },

    // There are three typesetters available
    // RevealMath.MathJax2 (default)
    // RevealMath.MathJax3
    // RevealMath.KaTeX
    //
    // More info at https://revealjs.com/math/
    plugins: [ RevealMath.MathJax2 ]
});
