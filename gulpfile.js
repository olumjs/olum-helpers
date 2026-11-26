const gulp = require("gulp");
const header = require("gulp-header");
const strip = require("gulp-strip-comments");
const pkgJSON = require("./package.json");

const comment =
`/**
* @name ${pkgJSON.name}
* @version ${pkgJSON.version}
* @copyright ${new Date().getFullYear()}
* @author ${pkgJSON.author}
* @license ${pkgJSON.license}
*/
`;

// src/helpers.js imports ./localize.js and ./origin.js, so all three ship side by side as ES modules.
// Comments are stripped first, then the license header is added back.
gulp.task("copy", () =>
  gulp
    .src("./src/*.js")
    .pipe(strip())
    .pipe(header(comment))
    .pipe(gulp.dest("dist"))
);

gulp.task("default", gulp.series(["copy"]));
