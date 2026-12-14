<?php

declare(strict_types=1);

namespace App\Tests\Entity;

use App\Entity\Promotion;
use PHPUnit\Framework\TestCase;

final class PromotionTest extends TestCase
{
    public function testDiscountedPriceRoundsToWholeGuineanFrancs(): void
    {
        $promotion = (new Promotion())->setDiscountPercent(15);

        self::assertSame(850, $promotion->discountedPrice(1000));
        self::assertSame(849, $promotion->discountedPrice(999));
    }

    public function testCampaignIsActiveForItsStartAndEndDatesOnlyWhenPublished(): void
    {
        $today = new \DateTimeImmutable('today');
        $promotion = (new Promotion())
            ->setStartDate($today)
            ->setEndDate($today->modify('+2 days'))
            ->setPublished(true);

        self::assertTrue($promotion->isActiveAt($today));
        self::assertTrue($promotion->isActiveAt($today->modify('+2 days')));
        self::assertFalse($promotion->isActiveAt($today->modify('-1 day')));
        self::assertFalse($promotion->isActiveAt($today->modify('+3 days')));

        $promotion->setPublished(false);
        self::assertFalse($promotion->isActiveAt($today));
    }

    public function testEnglishCopyIsOptionalAndTrimmed(): void
    {
        $promotion = new Promotion();

        self::assertNull($promotion->getTitleEn());
        self::assertNull($promotion->getDescriptionEn());

        $promotion
            ->setTitleEn('  Summer offer  ')
            ->setDescriptionEn('  Save on selected products.  ');

        self::assertSame('Summer offer', $promotion->getTitleEn());
        self::assertSame('Save on selected products.', $promotion->getDescriptionEn());

        $promotion->setTitleEn('  ')->setDescriptionEn('');

        self::assertNull($promotion->getTitleEn());
        self::assertNull($promotion->getDescriptionEn());
    }
}
