type Props = { title: string; intro: string };

function AuthHeading({ title, intro }: Props) {
    return (
        <div className="mb-8">
            <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-balance">{title}</h1>
            <p className="mt-3 leading-relaxed text-muted">{intro}</p>
        </div>
    );
}

export default AuthHeading;
