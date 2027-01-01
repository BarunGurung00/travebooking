import { prisma } from "@/lib/prisma";
import PermitSearchBand from "@/app/components/permits/PermitSearchBand";
import FloatingSavedPermits from "@/app/components/permits/FloatingSavedPermits";

const POPULAR_SLUGS = [
    "e-tims-registration",
    "sagarmatha-national-park",
    "khumbu-pasang-lhamu",
    "upper-mustang",
    "tourist-visa",
];

export default async function PermitsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const popularPermitsRaw = await prisma.permit.findMany({
        where: {
            type: "permit",
            slug: { in: POPULAR_SLUGS },
            parentId: { not: null },
            parent: {
                parentId: { not: null },
            },
        },
        include: {
            parent: {
                include: {
                    parent: {
                        select: { slug: true, name: true },
                    },
                },
            },
        },
    });

    // Sort by POPULAR_SLUGS order
    const orderedPopular = POPULAR_SLUGS.map((slug) =>
        popularPermitsRaw.find((p) => p.slug === slug)
    )
        .filter((p) => p && p.parent && p.parent.parent)
        .map((p) => p! as unknown as {
            id: number;
            name: string;
            slug: string;
            parent: {
                slug: string;
                name: string;
                parent: { slug: string; name: string };
            };
        });

    // Options for the floating "My saved permits" widget.
    const allPermits = await prisma.permit.findMany({
        where: { type: "permit" },
        select: {
            name: true,
            slug: true,
            parent: {
                select: {
                    slug: true,
                    parent: { select: { slug: true } },
                },
            },
        },
        orderBy: { name: "asc" },
    });

    const savedPermitOptions = allPermits.flatMap((permit) => {
        const categorySlug = permit.parent?.parent?.slug;
        const subcategorySlug = permit.parent?.slug;
        if (!categorySlug || !subcategorySlug) return [];
        return [
            {
                slug: permit.slug,
                name: permit.name,
                href: `/Nepal-Permits/${categorySlug}/${subcategorySlug}/${permit.slug}`,
            },
        ];
    });

    return (
        <>
            <PermitSearchBand popularPermits={orderedPopular} />

            {children}

            <FloatingSavedPermits permits={savedPermitOptions} />
        </>
    );
}