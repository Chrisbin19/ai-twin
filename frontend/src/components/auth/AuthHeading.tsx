type Props = { title: string; intro: string };

function AuthHeading({ title, intro }: Props) {
    return (
        <div className="mb-5 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-balance">{title}</h1>
            <p className="mt-2 sm:mt-3 leading-normal sm:leading-relaxed text-muted">{intro}</p>
        </div>
    );
}

export default AuthHeading;
