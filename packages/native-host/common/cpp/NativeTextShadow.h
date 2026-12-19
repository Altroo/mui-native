// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once
#include "NativeTextColors.h"
#include "NativeTextShadowPaint.h"

namespace altroo::text_shadow {
using namespace facebook::react;

inline Float finiteFloat(const folly::dynamic &value) {
  if (!value.isNumber() || !std::isfinite(value.asDouble()) ||
      std::abs(value.asDouble()) > std::numeric_limits<Float>::max())
    throw std::invalid_argument("Invalid native text shadow length");
  return static_cast<Float>(value.asDouble());
}

inline bool ownsField(const folly::dynamic &value) {
  return !value.isString() || value.getString() != "native";
}

inline Paint preparePaint(const PropsParserContext &context, const folly::dynamic &value,
                          bool allowForeground) {
  if (!value.isArray() || value.size() != 3)
    throw std::invalid_argument("Invalid native text shadow paint");
  Paint paint;
  paint.ownsColor = ownsField(value[0]);
  paint.ownsOffset = ownsField(value[1]);
  paint.ownsRadius = ownsField(value[2]);
  if (paint.ownsColor) {
    const auto *color = &value[0];
    if (allowForeground && color->isObject() && color->size() == 1 && color->count("foreground")) {
      paint.usesForeground = true;
      color = &color->at("foreground");
    }
    if (!color->isNull() &&
        (!color->isNumber() || !std::isfinite(color->asDouble()) ||
         std::floor(color->asDouble()) != color->asDouble() ||
         color->asDouble() < INT32_MIN || color->asDouble() > UINT32_MAX))
      throw std::invalid_argument("Invalid native text shadow color");
    paint.color = text_color::prepareColor(context, *color);
  }
  if (paint.ownsOffset && !value[1].isNull()) {
    if (!value[1].isArray() || value[1].size() != 2)
      throw std::invalid_argument("Invalid native text shadow offset");
    paint.offset = facebook::react::Size{finiteFloat(value[1][0]), finiteFloat(value[1][1])};
  }
  if (paint.ownsRadius && !value[2].isNull()) {
    paint.radius = finiteFloat(value[2]);
    if (paint.radius < 0) throw std::invalid_argument("Invalid native text shadow radius");
  }
  return paint;
}

inline std::shared_ptr<const Binding> prepareBinding(
    const PropsParserContext &context, const folly::dynamic &value) {
  if (value.isNull()) return nullptr;
  if (!value.isObject() || value.size() != 6 ||
      !value.count("schema") || (value.at("schema") != 1 && value.at("schema") != 2) ||
      !value.count("profile") || value.at("profile") != owned_channel::nativeProfile() ||
      !value.count("owner") || !value.at("owner").isString() || value.at("owner").getString().size() > 256 ||
      !value.count("key") || !value.at("key").isString() || value.at("key").getString().size() > 4096 ||
      !value.count("ordinary") || !value.count("cases") || !value.at("cases").isArray())
    throw std::invalid_argument("Invalid bounded native text shadow binding");
  const auto &owner = value.at("owner").getString();
  const auto &key = value.at("key").getString();
  const auto &cases = value.at("cases");
  if (owner.empty() != key.empty() || cases.size() != (owner.empty() ? 0 : 8))
    throw std::invalid_argument("Incomplete native text shadow owner");
  auto result = std::make_shared<Binding>();
  result->owner = owner;
  result->key = key;
  const bool allowForeground = value.at("schema") == 2;
  result->ordinary = preparePaint(context, value.at("ordinary"), allowForeground);
  if (!owner.empty()) {
    auto &paints = result->cases.emplace();
    for (std::size_t index = 0; index < paints.size(); ++index)
      paints[index] = preparePaint(context, cases[index], allowForeground);
  }
  return result;
}
} // namespace altroo::text_shadow
