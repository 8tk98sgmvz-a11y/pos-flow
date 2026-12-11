from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Protocol


@dataclass
class OrderItem:
    name: str
    price: float
    qty: int

    @property
    def line_total(self) -> float:
        return self.price * self.qty


@dataclass
class Order:
    order_id: str
    customer_email: str
    items: list[OrderItem]
    customer_type: str = "regular"
    coupon: str | None = None
    is_rush: bool = False

    @property
    def subtotal(self) -> float:
        return sum(item.line_total for item in self.items)


class PricingRule(Protocol):
    def apply(self, order: Order, total: float) -> float: ...


class CustomerDiscountRule:
    """Los clientes VIP reciben 10% sobre el total acumulado."""

    RATE = 0.10

    def apply(self, order: Order, total: float) -> float:
        if order.customer_type.lower() == "vip":
            return round(total * (1 - self.RATE), 2)
        return total


class CouponRule:
    """SAVE10 descuenta 10% sobre el total que llega a esta regla."""

    COUPONS = {"SAVE10": 0.10}

    def apply(self, order: Order, total: float) -> float:
        rate = self.COUPONS.get((order.coupon or "").upper(), 0.0)
        if rate == 0:
            return total
        return round(total * (1 - rate), 2)


class RushShippingRule:
    """Un pedido urgente suma un cargo fijo de envío."""

    FEE = 15.0

    def apply(self, order: Order, total: float) -> float:
        if order.is_rush:
            return round(total + self.FEE, 2)
        return total


class OrderRepository(Protocol):
    def save(self, order: Order, total: float) -> None: ...


class JsonFileOrderRepository:
    def __init__(self, path: str) -> None:
        self.path = Path(path)

    def save(self, order: Order, total: float) -> None:
        existing: list[dict] = []
        if self.path.exists():
            existing = json.loads(self.path.read_text(encoding="utf-8"))
        record = asdict(order)
        record["total"] = total
        existing.append(record)
        self.path.write_text(json.dumps(existing, indent=2), encoding="utf-8")


class EmailNotifier(Protocol):
    def send(self, email: str, order_id: str, total: float) -> None: ...


class ConsoleEmailNotifier:
    def send(self, email: str, order_id: str, total: float) -> None:
        print(f"Email a {email}: pedido {order_id} confirmado por {total:.2f}")


class OrderProcessor:
    def __init__(self, rules: list[PricingRule], repository: OrderRepository, notifier: EmailNotifier) -> None:
        self.rules = rules
        self.repository = repository
        self.notifier = notifier

    def process(self, order: Order) -> float:
        total = round(order.subtotal, 2)
        for rule in self.rules:
            total = rule.apply(order, total)
        self.repository.save(order, total)
        self.notifier.send(order.customer_email, order.order_id, total)
        return total


if __name__ == "__main__":
    order = Order(
        order_id="ORD-101",
        customer_email="ana@ejemplo.com",
        items=[OrderItem(name="Teclado", price=100.0, qty=1)],
        customer_type="vip",
        coupon="SAVE10",
        is_rush=True,
    )

    processor = OrderProcessor(
        rules=[CustomerDiscountRule(), CouponRule(), RushShippingRule()],
        repository=JsonFileOrderRepository("orders.json"),
        notifier=ConsoleEmailNotifier(),
    )

    final_total = processor.process(order)
    print("Total final:", final_total)
