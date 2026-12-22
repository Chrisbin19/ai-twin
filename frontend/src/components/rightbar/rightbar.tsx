
function Rightbar() {
    return (
        <div className="hidden lg:flex w-1/3 min-h-screen bg-[#20143e] text-white px-10 py-8 flex flex-col gap-[50px]">

            {/* Header */}
            <div className="flex justify-between text-[10px] tracking-widest text-purple-200">
                <span>AI TWIN / USER PORTAL</span>
                <span>01</span>
            </div>

            {/* Illustration */}

            <div className="flex-1 flex items-center justify-center">

                <svg
                    viewBox="0 0 400 400"
                    className="w-full max-w-[350px] h-auto"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <linearGradient id="topLayer" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#c49aff" />
                            <stop offset="100%" stopColor="#8045dc" />
                        </linearGradient>

                        <linearGradient id="middleLayer" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#9865e8" />
                            <stop offset="100%" stopColor="#6436b9" />
                        </linearGradient>

                        <linearGradient id="bottomLayer" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#7945cc" />
                            <stop offset="100%" stopColor="#48218e" />
                        </linearGradient>

                        <filter id="glow">
                            <feGaussianBlur stdDeviation="12" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Orbital circles */}
                    <g fill="none" stroke="#a78bfa" strokeOpacity="0.18">
                        <circle cx="200" cy="200" r="145" />
                        <circle cx="200" cy="200" r="115" />
                        <circle cx="200" cy="200" r="85" strokeDasharray="3 5" />
                        <circle cx="200" cy="200" r="55" strokeDasharray="2 5" />
                    </g>

                    {/* Cross lines */}
                    <g stroke="#a78bfa" strokeOpacity="0.15">
                        <line x1="45" y1="200" x2="355" y2="200" />
                        <line x1="200" y1="45" x2="200" y2="355" />
                    </g>

                    {/* Orbiting dots */}
                    <circle cx="270" cy="90" r="5" fill="#e9d5ff" />
                    <circle cx="105" cy="250" r="3.5" fill="#a78bfa" />
                    <circle cx="285" cy="280" r="2.5" fill="#c4b5fd" />

                    {/* Glow behind the layers */}
                    <ellipse
                        cx="200"
                        cy="205"
                        rx="75"
                        ry="30"
                        fill="#8b5cf6"
                        opacity="0.2"
                        filter="url(#glow)"
                    />

                    {/* Bottom layer */}
                    <polygon
                        points="200,215 280,175 280,195 200,235 120,195 120,175"
                        fill="url(#bottomLayer)"
                        stroke="#a78bfa"
                        strokeOpacity="0.7"
                    />

                    {/* Middle layer */}
                    <polygon
                        points="200,195 280,155 280,175 200,215 120,175 120,155"
                        fill="url(#middleLayer)"
                        stroke="#c4b5fd"
                        strokeOpacity="0.8"
                    />

                    {/* Top layer */}
                    <polygon
                        points="200,175 280,135 200,95 120,135"
                        fill="url(#topLayer)"
                        stroke="#e9d5ff"
                        strokeWidth="1.2"
                        filter="url(#glow)"
                    />

                    {/* Inner diamond */}
                    <polygon
                        points="200,125 235,143 200,161 165,143"
                        fill="none"
                        stroke="#f3e8ff"
                        strokeWidth="1.5"
                    />

                </svg>

            </div>


            {/* Content */}
            <div className="mb-12">
                <h1 className="text-4xl font-bold leading-tight mb-4">
                    Expert answers,<br />
                    closer than ever.
                </h1>

                <p className="text-sm text-purple-200 leading-relaxed max-w-md">
                    Ask the AI twin first. When a question needs a human,
                    the expert can follow up directly.
                </p>
            </div>

            {/* Footer */}
            <div className="flex justify-between text-[9px] tracking-widest text-purple-300">
                <span>BUILT FOR CURIOUS MINDS</span>
                <span>AI + HUMAN</span>
            </div>

        </div>
    );
}

export default Rightbar;
