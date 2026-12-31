type Props = { title: string; intro: string };

function AuthHeading({ title, intro }: Props) {
    return (
        <div className="mb-5 sm:mb-8 short:mb-5">
            <h1 className="text-3xl sm:text-4xl short:text-3xl font-bold leading-[1.05] tracking-[-0.035em] text-balance">{title}</h1>
            <p className="mt-2 sm:mt-3 short:mt-1.5 shorter:hidden leading-normal sm:leading-relaxed short:leading-normal text-muted">{intro}</p>
        </div>
    );
}

export default AuthHeading;
