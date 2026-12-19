// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once
#include <react/renderer/attributedstring/TextAttributes.h>
#include <array>
#include <cmath>
#include <limits>
#include <optional>
#include <string>

namespace altroo::text_shadow {
using namespace facebook::react;
struct Paint {
  SharedColor color;
  std::optional<facebook::react::Size> offset;
  Float radius{std::numeric_limits<Float>::quiet_NaN()};
  bool ownsColor{};
  bool ownsOffset{};
  bool ownsRadius{};

  bool changes(const TextAttributes &current) const {
    return (ownsColor && color != current.textShadowColor) ||
        (ownsOffset && offset != current.textShadowOffset) ||
        (ownsRadius && radius != current.textShadowRadius &&
         !(std::isnan(radius) && std::isnan(current.textShadowRadius)));
  }

  void apply(TextAttributes &attributes) const {
    if (ownsColor) attributes.textShadowColor = color;
    if (ownsOffset) attributes.textShadowOffset = offset;
    if (ownsRadius) attributes.textShadowRadius = radius;
  }
};

struct Binding {
  std::string owner;
  std::string key;
  Paint ordinary;
  std::optional<std::array<Paint, 8>> cases;
};

} // namespace altroo::text_shadow
