import React from 'react';
import { notFound } from 'next/navigation';
import { ADAMS_PEAK_PACKAGES, getAdamsPeakVehicleBySlug } from '../vehicles';
import VehiclePackageClient from './VehiclePackageClient';

export function generateStaticParams() {
    return ADAMS_PEAK_PACKAGES.map((pkg) => ({
        vehicle: pkg.slug,
    }));
}

export default async function AdamsPeakVehicleDetailPage({
    params,
}: {
    params: Promise<{ vehicle: string }>;
}) {
    const { vehicle: slug } = await params;
    const vehicle = getAdamsPeakVehicleBySlug(slug);

    if (!vehicle) {
        notFound();
    }

    return <VehiclePackageClient vehicle={vehicle} />;
}
