// Runs well below the picture, so the window edge always cuts through solid colour
const profile =
    "M-125 900C-122 690 -75 610 10 562C78 520 124 440 88 400C40 350 8 290 10 200C12 80 100 5 190 5C270 5 322 60 324 140C325 160 332 168 326 190C332 214 360 240 374 262C380 274 368 282 346 284C342 292 346 298 356 306C364 314 356 322 340 326C356 330 358 342 350 350C342 356 336 362 342 378C350 408 336 430 300 430C272 430 250 424 236 440C226 480 250 530 330 562C410 594 440 640 452 900z"

const colours = ["#f3d9a4", "#efc1a2", "#d9c9b0", "#bcd6c4", "#8fbfa8", "#5f9a86", "#14584e"]

/** Decorative picture beside the login and register forms. No frame: it stands on the bottom of the window. */
function AuthArt() {
    return (
        <div aria-hidden="true" className="h-full overflow-hidden">
            <svg viewBox="-110 -60 960 1010" preserveAspectRatio="xMidYMax meet" className="block w-full h-full overflow-visible">
                <circle cx="385" cy="430" r="430" fill="var(--color-shade)" />

                {colours.map((colour, i) => (
                    <path
                        key={colour}
                        d={profile}
                        fill={colour}
                        transform={`translate(${330 - i * 50} ${70 + i * 17}) scale(1.17)`}
                    />
                ))}

                <g transform="translate(212 372)" fill="none" stroke="#fbeec6" strokeWidth="2.5">
                    <circle r="78" opacity="0.5" />
                    <circle r="56" opacity="0.75" />
                    <circle r="35" fill="#fbeec6" stroke="none" />
                    <path
                        d="M0 17C-20 3 -18 -14 -8 -14Q0 -14 0 -7Q0 -14 8 -14C18 -14 20 3 0 17z"
                        fill="#e19c7f"
                        stroke="none"
                    />
                </g>
            </svg>
        </div>
    )
}

export default AuthArt