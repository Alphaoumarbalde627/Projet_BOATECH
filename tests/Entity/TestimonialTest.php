<?php

declare(strict_types=1);

namespace App\Tests\Entity;

use App\Entity\Testimonial;
use PHPUnit\Framework\TestCase;

final class TestimonialTest extends TestCase
{
    public function testNewTestimonialWaitsForModerationAndNormalizesSubmittedText(): void
    {
        $testimonial = (new Testimonial())
            ->setAuthorName('  Aïssatou Diallo  ')
            ->setRole('  Gérante  ')
            ->setQuote('  Très bon accompagnement du début à la fin.  ');

        self::assertFalse($testimonial->isApproved());
        self::assertSame('Aïssatou Diallo', $testimonial->getAuthorName());
        self::assertSame('Gérante', $testimonial->getRole());
        self::assertSame('Très bon accompagnement du début à la fin.', $testimonial->getQuote());
    }

    public function testRoleCanBeOmitted(): void
    {
        $testimonial = (new Testimonial())->setRole('   ');

        self::assertNull($testimonial->getRole());
    }
}
