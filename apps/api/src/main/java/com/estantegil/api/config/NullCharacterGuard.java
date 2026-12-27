package com.estantegil.api.config;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.deser.std.StringDeserializer;
import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import java.beans.PropertyEditorSupport;
import java.io.IOException;
import org.springframework.boot.jackson.JsonComponent;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.InitBinder;

/** O PostgreSQL não guarda o caractere nulo em texto. O pedido é recusado (400) antes de chegar ao banco. */
@ControllerAdvice
public class NullCharacterGuard {

    @InitBinder
    void parameters(WebDataBinder binder) {
        binder.registerCustomEditor(String.class, new PropertyEditorSupport() {
            @Override
            public void setAsText(String text) {
                if (hasNull(text)) throw new IllegalArgumentException("Caractere nulo.");
                setValue(text);
            }
        });
    }

    /** O mesmo cuidado para os textos do corpo em JSON. */
    @JsonComponent
    public static class Body extends StringDeserializer {
        @Override
        public String deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            String text = super.deserialize(parser, context);
            if (hasNull(text)) throw InvalidFormatException.from(parser, "Caractere nulo.", null, String.class);
            return text;
        }
    }

    private static boolean hasNull(String text) {
        return text != null && text.indexOf('\0') >= 0;
    }
}
