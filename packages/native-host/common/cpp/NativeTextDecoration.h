// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once
#include "NativeTextColors.h"
#include <react/renderer/attributedstring/TextAttributes.h>
#include <array>
#include <cmath>

namespace altroo::text_decoration {
using namespace facebook::react;
inline constexpr const char *markerName = "AltrooMUIDistinctDecorationMarkerV1";

inline bool validStroke(const folly::dynamic *stroke) {
  if (!stroke || !stroke->isObject() || stroke->size() != 2) return false;
  const auto *color = stroke->get_ptr("color");
  const auto *style = stroke->get_ptr("style");
  if (!color || !color->isNumber() || !style || !style->isString()) return false;
  const auto rgba = color->asDouble();
  const auto &pattern = style->getString();
  return std::isfinite(rgba) && rgba >= 0 && rgba <= UINT32_MAX && std::floor(rgba) == rgba &&
      (pattern == "solid" || pattern == "double" || pattern == "dotted" ||
       pattern == "dashed" || pattern == "wavy");
}

inline bool validEffect(const folly::dynamic &value) {
  return (value.isBool() && !value.getBool()) ||
      (value.isObject() && value.size() == 2 &&
       validStroke(value.get_ptr("underline")) && validStroke(value.get_ptr("line-through")));
}

template <typename T, std::size_t Size>
std::optional<T> readChoice(const folly::dynamic &value, const std::array<T, Size> &choices) {
  if (value.isNull()) return std::nullopt;
  if (!value.isNumber() || !std::isfinite(value.asDouble()) ||
      value.asDouble() < 0 || value.asDouble() >= Size ||
      std::floor(value.asDouble()) != value.asDouble())
    throw std::invalid_argument("Invalid native decoration choice");
  return choices[static_cast<std::size_t>(value.asDouble())];
}

struct Paint {
  std::optional<TextDecorationLineType> line;
  std::optional<TextDecorationStyle> style;
  SharedColor color;
  bool ownsColor{};
  folly::dynamic effect{false};

  bool changes(const TextAttributes &current) const {
    return line != current.textDecorationLineType || style != current.textDecorationStyle ||
        (ownsColor && color != current.textDecorationColor);
  }

  void apply(TextAttributes &attributes) const {
    attributes.textDecorationLineType = line;
    attributes.textDecorationStyle = style;
    if (ownsColor) attributes.textDecorationColor = color;
  }
};

inline Paint preparePaint(const PropsParserContext &context, const folly::dynamic &value, bool ordinary = false) {
  if (!value.isArray() || value.size() != 4 || !validEffect(value[3]))
    throw std::invalid_argument("Invalid native decoration paint");
  constexpr std::array lines{TextDecorationLineType::None, TextDecorationLineType::Underline,
      TextDecorationLineType::Strikethrough, TextDecorationLineType::UnderlineStrikethrough};
  constexpr std::array styles{TextDecorationStyle::Solid, TextDecorationStyle::Double,
      TextDecorationStyle::Dotted, TextDecorationStyle::Dashed, TextDecorationStyle::Wavy};
  const bool ownsColor = !(ordinary && value[2].isString() && value[2].getString() == "native");
  return {readChoice(value[0], lines), readChoice(value[1], styles),
      ownsColor ? text_color::prepareColor(context, value[2]) : SharedColor{}, ownsColor, value[3]};
}

struct Binding {
  std::string owner;
  std::string key;
  Paint ordinary;
  std::optional<std::array<Paint, 8>> cases;
};

inline std::shared_ptr<const Binding> prepareBinding(
    const PropsParserContext &context, const folly::dynamic &value) {
  if (!value.isObject() || value.size() != 6 ||
      !value.count("schema") || value.at("schema") != 2 ||
      !value.count("profile") || value.at("profile") != owned_channel::nativeProfile() ||
      !value.count("owner") || !value.at("owner").isString() || value.at("owner").getString().size() > 256 ||
      !value.count("key") || !value.at("key").isString() || value.at("key").getString().size() > 4096 ||
      !value.count("ordinary") || !value.count("cases") || !value.at("cases").isArray())
    throw std::invalid_argument("Invalid bounded native decoration binding");
  const auto &owner = value.at("owner").getString();
  const auto &key = value.at("key").getString();
  const auto &cases = value.at("cases");
  if (owner.empty() != key.empty() || cases.size() != (owner.empty() ? 0 : 8))
    throw std::invalid_argument("Incomplete native decoration owner");

  auto result = std::make_shared<Binding>();
  result->owner = owner;
  result->key = key;
  result->ordinary = preparePaint(context, value.at("ordinary"), true);
  if (!owner.empty()) {
    auto &paints = result->cases.emplace();
    for (std::size_t index = 0; index < paints.size(); ++index)
      paints[index] = preparePaint(context, cases[index]);
  }
  return result;
}
} // namespace altroo::text_decoration
